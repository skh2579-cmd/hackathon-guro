// 디자인 JSON 변환·검증 (spec §6.8). Fabric 과 무관한 순수 함수.

import {
  CANVAS_VERSION,
  SHIRT_COLORS,
  SHIRT_TYPES,
  type ShirtColor,
  type ShirtType,
} from "@/constants/design-studio";
import type { DesignData, DesignImage, SideDesign } from "@/types/design";
import type { Size } from "./geometry";

/** 논리 좌표계 기준 이미지 배치 (중심점, 회전 전 표시 크기, 도) */
export type Placement = { cx: number; cy: number; width: number; height: number; angle: number };

const round = (n: number, digits = 6) => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};

export function normalizeAngle(angle: number): number {
  const a = ((angle % 360) + 360) % 360;
  const r = round(a, 4);
  return r === 360 ? 0 : r;
}

export function toNormalized(p: Placement, base: Size) {
  return {
    x: round(p.cx / base.width),
    y: round(p.cy / base.height),
    width: round(p.width / base.width),
    height: round(p.height / base.height),
    rotation: normalizeAngle(p.angle),
  };
}

export function fromNormalized(img: Pick<DesignImage, "x" | "y" | "width" | "height" | "rotation">, base: Size): Placement {
  return {
    cx: img.x * base.width,
    cy: img.y * base.height,
    width: img.width * base.width,
    height: img.height * base.height,
    angle: img.rotation,
  };
}

export function createEmptyDesign(designId: string, shirtType: ShirtType, shirtColor: ShirtColor): DesignData {
  return {
    design_id: designId,
    shirt_type: shirtType,
    shirt_color: shirtColor,
    canvas_version: CANVAS_VERSION,
    front: { images: [] },
    back: { images: [] },
  };
}

export function countImages(design: DesignData): number {
  return design.front.images.length + design.back.images.length;
}

// ---- 저장 데이터 검증 (손상되었거나 조작된 JSON 을 그대로 불러오지 않는다) ----

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isFiniteNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function parseImage(raw: unknown): DesignImage | null {
  if (!isObj(raw)) return null;
  const { asset_id, image_url, original_filename, x, y, width, height, rotation } = raw;
  if (typeof asset_id !== "string" || asset_id.length === 0) return null;
  if (image_url !== null && typeof image_url !== "string") return null;
  if (typeof original_filename !== "string") return null;
  if (![x, y, width, height, rotation].every(isFiniteNum)) return null;
  const [nx, ny, nw, nh, nr] = [x, y, width, height, rotation] as number[];
  if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
  if (nw <= 0 || nw > 2 || nh <= 0 || nh > 2) return null;
  return {
    asset_id,
    image_url: image_url as string | null,
    original_filename,
    x: nx,
    y: ny,
    width: nw,
    height: nh,
    rotation: normalizeAngle(nr),
  };
}

function parseSide(raw: unknown): SideDesign | null {
  if (!isObj(raw) || !Array.isArray(raw.images)) return null;
  const images: DesignImage[] = [];
  for (const item of raw.images) {
    const img = parseImage(item);
    if (!img) return null;
    images.push(img);
  }
  return { images };
}

export function parseDesignData(raw: unknown): DesignData | null {
  if (!isObj(raw)) return null;
  const { design_id, shirt_type, shirt_color, canvas_version, front, back } = raw;
  if (typeof design_id !== "string" || design_id.length === 0) return null;
  if (typeof shirt_type !== "string" || !(shirt_type in SHIRT_TYPES)) return null;
  if (!SHIRT_COLORS.some((c) => c.id === shirt_color)) return null;
  if (canvas_version !== CANVAS_VERSION) return null;
  const f = parseSide(front);
  const b = parseSide(back);
  if (!f || !b) return null;
  return {
    design_id,
    shirt_type: shirt_type as ShirtType,
    shirt_color: shirt_color as ShirtColor,
    canvas_version,
    front: f,
    back: b,
  };
}
