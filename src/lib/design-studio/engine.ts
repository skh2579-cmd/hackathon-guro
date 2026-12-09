// Fabric.js 캔버스 래퍼 (spec §6.6, §6.7). 브라우저 전용 — 컴포넌트에서 dynamic import 로만 불러온다.

import { Canvas, FabricImage, Point, Rect, StaticCanvas, type FabricObject } from "fabric";
import {
  CANVAS_BACKGROUND,
  CANVAS_BASE,
  SHIRT_TYPES,
  mockupUrl,
  type PrintSide,
  type ShirtColor,
  type ShirtType,
} from "@/constants/design-studio";
import type { DesignImage, SideDesign } from "@/types/design";
import { areaToBox, clampOffset, fitScale, isBoxInside, rotatedBounds, type Box } from "./geometry";
import { fromNormalized, toNormalized, type Placement } from "./serialize";

/** 캔버스에 올릴 이미지 소스 (원본 Blob 의 object URL) */
export type AssetSource = { id: string; url: string; original_filename: string };

type ImageMeta = { assetId: string; originalFilename: string };
type Transform = { left: number; top: number; scaleX: number; scaleY: number; angle: number };

export type EngineEvents = {
  onSelectionChange?: (selectedCount: number) => void;
  /** 사용자가 디자인을 변경했을 때 (추가·삭제·이동·크기·회전) */
  onChange?: () => void;
};

const OBJECT_STYLE = {
  cornerSize: 12,
  touchCornerSize: 40,
  transparentCorners: false,
  cornerColor: "#111111",
  cornerStrokeColor: "#ffffff",
  borderColor: "#b8a88a",
  borderScaleFactor: 1.5,
  lockScalingFlip: true,
  padding: 0,
} as const;

function printAreaBox(type: ShirtType, side: PrintSide): Box {
  return areaToBox(SHIRT_TYPES[type].printAreas[side], CANVAS_BASE);
}

function placementOf(obj: FabricObject): Placement {
  const c = obj.getCenterPoint();
  return { cx: c.x, cy: c.y, width: obj.width * obj.scaleX, height: obj.height * obj.scaleY, angle: obj.angle };
}

function boundsOf(obj: FabricObject): Box {
  const p = placementOf(obj);
  return rotatedBounds(p.cx, p.cy, p.width, p.height, p.angle);
}

async function loadMockup(type: ShirtType, side: PrintSide, color: ShirtColor) {
  const img = await FabricImage.fromURL(mockupUrl(type, side, color));
  img.set({
    originX: "left",
    originY: "top",
    left: 0,
    top: 0,
    scaleX: CANVAS_BASE.width / img.width,
    scaleY: CANVAS_BASE.height / img.height,
  });
  return img;
}

/** 저장된 배치 정보로 이미지 생성 */
async function createPlacedImage(url: string, image: DesignImage) {
  const img = await FabricImage.fromURL(url);
  const p = fromNormalized(image, CANVAS_BASE);
  img.set({
    originX: "center",
    originY: "center",
    left: p.cx,
    top: p.cy,
    scaleX: p.width / img.width,
    scaleY: p.height / img.height,
    angle: p.angle,
  });
  return img;
}

export class StudioEngine {
  private canvas: Canvas;
  private areaRect: Rect | null = null;
  private area: Box;
  private meta = new WeakMap<FabricObject, ImageMeta>();
  private lastValid = new WeakMap<FabricObject, Transform>();
  private loadToken = 0;

  constructor(
    el: HTMLCanvasElement,
    private type: ShirtType,
    private side: PrintSide,
    private events: EngineEvents = {},
  ) {
    this.area = printAreaBox(type, side);
    this.canvas = new Canvas(el, {
      width: CANVAS_BASE.width,
      height: CANVAS_BASE.height,
      backgroundColor: CANVAS_BACKGROUND,
      preserveObjectStacking: true,
      selection: false, // 다중 선택 비활성 — 한 번에 하나씩 편집
      uniformScaling: true,
    });

    this.canvas.on("object:moving", ({ target }) => this.constrain(target, "move"));
    this.canvas.on("object:scaling", ({ target }) => this.constrain(target, "transform"));
    this.canvas.on("object:rotating", ({ target }) => this.constrain(target, "transform"));
    this.canvas.on("object:modified", ({ target }) => {
      if (target) this.constrain(target, "move");
      this.events.onChange?.();
    });
    const emitSelection = () => this.events.onSelectionChange?.(this.canvas.getActiveObjects().length);
    this.canvas.on("selection:created", emitSelection);
    this.canvas.on("selection:updated", emitSelection);
    this.canvas.on("selection:cleared", emitSelection);
  }

  /** 표시 폭에 맞춰 캔버스 크기와 zoom 조정 — 논리 좌표는 그대로 (spec §6.7 좌표 비율 유지) */
  resize(displayWidth: number) {
    if (displayWidth <= 0) return;
    const zoom = displayWidth / CANVAS_BASE.width;
    this.canvas.setDimensions({ width: displayWidth, height: CANVAS_BASE.height * zoom });
    this.canvas.setZoom(zoom);
    this.canvas.requestRenderAll();
  }

  async setMockup(side: PrintSide, color: ShirtColor) {
    const token = ++this.loadToken;
    const bg = await loadMockup(this.type, side, color);
    if (token !== this.loadToken) return;
    this.canvas.backgroundImage = bg;
    this.setPrintArea(side);
    this.canvas.requestRenderAll();
  }

  private setPrintArea(side: PrintSide) {
    this.side = side;
    this.area = printAreaBox(this.type, side);
    if (this.areaRect) this.canvas.remove(this.areaRect);
    this.areaRect = new Rect({
      originX: "left",
      originY: "top",
      left: this.area.left,
      top: this.area.top,
      width: this.area.width,
      height: this.area.height,
      fill: "rgba(184,168,138,0.06)",
      stroke: "#b8a88a",
      strokeWidth: 1,
      strokeDashArray: [6, 4],
      strokeUniform: true,
      selectable: false,
      evented: false,
      excludeFromExport: true,
    });
    this.canvas.insertAt(0, this.areaRect);
  }

  /** 한 면의 디자인을 캔버스에 불러온다 (기존 이미지는 제거) */
  async loadSide(side: SideDesign, resolveUrl: (assetId: string) => string | undefined) {
    const token = ++this.loadToken;
    const images = await Promise.all(
      side.images.map(async (image) => {
        const url = resolveUrl(image.asset_id);
        if (!url) return null;
        try {
          return { image, obj: await createPlacedImage(url, image) };
        } catch {
          return null;
        }
      }),
    );
    if (token !== this.loadToken) return;
    this.removeImages();
    for (const item of images) {
      if (!item) continue;
      this.prepare(item.obj, { assetId: item.image.asset_id, originalFilename: item.image.original_filename });
      this.canvas.add(item.obj);
      this.constrain(item.obj, "move");
    }
    this.canvas.requestRenderAll();
  }

  /** 현재 캔버스 상태를 디자인 데이터로 읽는다 (쌓임 순서 유지) */
  readSide(): SideDesign {
    const images: DesignImage[] = [];
    for (const obj of this.canvas.getObjects()) {
      const m = this.meta.get(obj);
      if (!m) continue;
      images.push({
        asset_id: m.assetId,
        image_url: null,
        original_filename: m.originalFilename,
        ...toNormalized(placementOf(obj), CANVAS_BASE),
      });
    }
    return { images };
  }

  imageCount() {
    return this.canvas.getObjects().filter((o) => this.meta.has(o)).length;
  }

  /** 업로드한 이미지를 인쇄 영역 중앙에 영역 70% 크기로 배치 */
  async addImage(asset: AssetSource) {
    const img = await FabricImage.fromURL(asset.url);
    const scale = fitScale({ width: img.width, height: img.height }, this.area, 0.7);
    img.set({
      originX: "center",
      originY: "center",
      left: this.area.left + this.area.width / 2,
      top: this.area.top + this.area.height / 2,
      scaleX: scale,
      scaleY: scale,
    });
    this.prepare(img, { assetId: asset.id, originalFilename: asset.original_filename });
    this.canvas.add(img);
    this.canvas.setActiveObject(img);
    this.canvas.requestRenderAll();
    this.events.onChange?.();
  }

  deleteSelected(): number {
    const targets = this.canvas.getActiveObjects().filter((o) => this.meta.has(o));
    if (targets.length === 0) return 0;
    this.canvas.discardActiveObject();
    this.canvas.remove(...targets);
    this.canvas.requestRenderAll();
    this.events.onChange?.();
    return targets.length;
  }

  clearImages() {
    const had = this.imageCount() > 0;
    this.removeImages();
    this.canvas.requestRenderAll();
    if (had) this.events.onChange?.();
  }

  dispose() {
    this.loadToken++;
    void this.canvas.dispose();
  }

  private removeImages() {
    this.canvas.discardActiveObject();
    const images = this.canvas.getObjects().filter((o) => this.meta.has(o));
    if (images.length) this.canvas.remove(...images);
  }

  private prepare(obj: FabricObject, meta: ImageMeta) {
    obj.set(OBJECT_STYLE);
    // 비율 고정: 모서리 핸들만 사용
    obj.setControlsVisibility({ mt: false, mb: false, ml: false, mr: false });
    this.meta.set(obj, meta);
    this.saveValid(obj);
  }

  private saveValid(obj: FabricObject) {
    this.lastValid.set(obj, { left: obj.left, top: obj.top, scaleX: obj.scaleX, scaleY: obj.scaleY, angle: obj.angle });
  }

  /**
   * 인쇄 가능 영역 제한 (spec §6.7) — 회전을 반영한 실제 외곽 경계로 검사.
   * move: 영역 안으로 밀어 넣음 / transform(크기·회전): 벗어나면 직전 유효 상태로 되돌림
   */
  private constrain(obj: FabricObject | undefined, mode: "move" | "transform") {
    if (!obj || !this.meta.has(obj)) return;
    const box = boundsOf(obj);

    if (mode === "move") {
      const { dx, dy } = clampOffset(box, this.area);
      if (dx !== 0 || dy !== 0) obj.set({ left: obj.left + dx, top: obj.top + dy });
      if (isBoxInside(boundsOf(obj), this.area)) {
        this.saveValid(obj);
      } else {
        this.shrinkToFit(obj);
      }
    } else if (isBoxInside(box, this.area)) {
      this.saveValid(obj);
    } else {
      const prev = this.lastValid.get(obj);
      if (prev) obj.set(prev);
    }
    obj.setCoords();
  }

  /** 영역보다 큰 이미지(예: 저장 데이터 손상)를 영역 안으로 축소 */
  private shrinkToFit(obj: FabricObject) {
    const box = boundsOf(obj);
    const factor = Math.min(this.area.width / box.width, this.area.height / box.height) * 0.98;
    obj.set({ scaleX: obj.scaleX * factor, scaleY: obj.scaleY * factor });
    const c = obj.getCenterPoint();
    const { dx, dy } = clampOffset(boundsOf(obj), this.area);
    obj.setPositionByOrigin(new Point(c.x + dx, c.y + dy), "center", "center");
    this.saveValid(obj);
  }
}

/** 미리보기 PNG 생성 (spec §6.9 앞면/뒷면 미리보기). 인쇄 영역 점선은 포함하지 않는다. */
export async function renderPreview(
  type: ShirtType,
  side: PrintSide,
  color: ShirtColor,
  design: SideDesign,
  resolveUrl: (assetId: string) => string | undefined,
  multiplier = 1.5,
): Promise<Blob | null> {
  const el = document.createElement("canvas");
  const canvas = new StaticCanvas(el, {
    width: CANVAS_BASE.width,
    height: CANVAS_BASE.height,
    backgroundColor: CANVAS_BACKGROUND,
    enableRetinaScaling: false,
  });
  try {
    canvas.backgroundImage = await loadMockup(type, side, color);
    for (const image of design.images) {
      const url = resolveUrl(image.asset_id);
      if (!url) continue;
      canvas.add(await createPlacedImage(url, image));
    }
    canvas.renderAll();
    return await canvas.toBlob({ format: "png", multiplier });
  } finally {
    void canvas.dispose();
  }
}
