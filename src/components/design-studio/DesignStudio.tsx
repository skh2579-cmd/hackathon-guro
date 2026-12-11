"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { deleteServerDesign, listServerDesigns, loadServerDesign, saveDesignToServer, type ServerDesignSummary } from "@/app/actions/designs";
import { authClient } from "@/lib/auth/client";
import { uploadFile } from "@/lib/upload/client";
import {
  DEFAULT_SHIRT_COLOR,
  DEFAULT_SHIRT_TYPE,
  PRINT_SIDES,
  SHIRT_COLORS,
  SHIRT_TYPES,
  UPLOAD_ACCEPT,
  UPLOAD_LIMITS,
  type PrintSide,
  type ShirtColor,
} from "@/constants/design-studio";
import type { StudioEngine } from "@/lib/design-studio/engine";
import { createEmptyDesign, parseDesignData } from "@/lib/design-studio/serialize";
import {
  checkImageDimensions,
  checkImageFile,
  createSafeFilename,
  sanitizeDisplayName,
} from "@/lib/validations/image-upload";
import { localDesignRepository as repo } from "@/services/design-storage";
import type { DesignAsset, DesignData, SavedDesign, SideDesign } from "@/types/design";
import { PreviewModal } from "./PreviewModal";
import { PrintNotice } from "./PrintNotice";
import { SavedDesigns } from "./SavedDesigns";
import { ServerDesigns } from "./ServerDesigns";

/** serverId: 저장소에 업로드·확인된 design_assets id (로그인 저장 시) */
type LoadedAsset = { asset: DesignAsset; url: string; serverId?: string };
type ServerDesignRef = { id: string; number: string };
type Message = { type: "info" | "error"; text: string } | null;

const newDesignId = () => `local-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
const shirtType = DEFAULT_SHIRT_TYPE;

/** uploadsEnabled: 파일 저장소 사용 가능 여부 (서버에서 판단) — 불가하면 로그인 사용자도 브라우저에 저장 */
export function DesignStudio({ uploadsEnabled = true }: { uploadsEnabled?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const engineRef = useRef<StudioEngine | null>(null);
  const assetsRef = useRef(new Map<string, LoadedAsset>());
  // 편집 중인 디자인 (현재 면은 캔버스가 최신 — syncCurrentSide 로 반영)
  // design_id 는 브라우저에서 마운트 후 발급 (prerender 중 시간·난수 사용 방지)
  const designRef = useRef<DesignData>(createEmptyDesign("", shirtType, DEFAULT_SHIRT_COLOR));

  const [ready, setReady] = useState(false);
  const [side, setSide] = useState<PrintSide>("front");
  const [color, setColor] = useState<ShirtColor>(DEFAULT_SHIRT_COLOR);
  const [designId, setDesignId] = useState("");
  const [selectedCount, setSelectedCount] = useState(0);
  const [imageCount, setImageCount] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [saved, setSaved] = useState<SavedDesign[]>([]);
  const [preview, setPreview] = useState<Record<PrintSide, string | null> | null>(null);
  // 로그인 사용자는 내 계정(서버)에 저장 — 비로그인은 브라우저(IndexedDB)
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const loggedIn = !!session?.user;
  const serverSave = loggedIn && uploadsEnabled;
  const [serverDesign, setServerDesign] = useState<ServerDesignRef | null>(null);
  const [serverList, setServerList] = useState<ServerDesignSummary[]>([]);
  const openedFromParam = useRef(false);

  const resolveUrl = useCallback((assetId: string) => assetsRef.current.get(assetId)?.url, []);

  const refreshServer = useCallback(async () => {
    const res = await listServerDesigns();
    if (res.ok) setServerList(res.data);
  }, []);

  const refreshSaved = useCallback(async () => {
    try {
      setSaved(await repo.list());
    } catch (e) {
      setMessage({ type: "error", text: e instanceof Error ? e.message : "저장된 디자인을 불러오지 못했습니다." });
    }
  }, []);

  // ---- 캔버스 초기화 (Fabric 은 브라우저에서만 로드) ----
  useEffect(() => {
    let disposed = false;
    let observer: ResizeObserver | null = null;
    const assets = assetsRef.current;

    (async () => {
      const { StudioEngine } = await import("@/lib/design-studio/engine");
      if (disposed || !canvasElRef.current || !containerRef.current) return;
      const id = newDesignId();
      designRef.current = { ...designRef.current, design_id: id };
      setDesignId(id);
      const engine = new StudioEngine(canvasElRef.current, shirtType, "front", {
        onSelectionChange: setSelectedCount,
        onChange: () => {
          setDirty(true);
          setImageCount(engineRef.current?.imageCount() ?? 0);
        },
      });
      engineRef.current = engine;
      engine.resize(containerRef.current.clientWidth);
      observer = new ResizeObserver(([entry]) => engine.resize(entry.contentRect.width));
      observer.observe(containerRef.current);
      await engine.setMockup("front", DEFAULT_SHIRT_COLOR);
      if (!disposed) setReady(true);
      await refreshSaved();
    })().catch(() => {
      if (!disposed) setMessage({ type: "error", text: "편집기를 불러오지 못했습니다. 페이지를 새로고침해 주세요." });
    });

    return () => {
      disposed = true;
      observer?.disconnect();
      engineRef.current?.dispose();
      engineRef.current = null;
      assets.forEach(({ url }) => URL.revokeObjectURL(url));
      assets.clear();
    };
  }, [refreshSaved]);

  // Delete / Backspace 로 선택 이미지 삭제 (입력창 포커스 시 제외)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || (el as HTMLElement).isContentEditable)) return;
      if (engineRef.current?.deleteSelected()) e.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const syncCurrentSide = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return designRef.current;
    designRef.current = { ...designRef.current, [side]: engine.readSide() };
    return designRef.current;
  }, [side]);

  // ---- 면 / 색상 ----
  const changeSide = async (next: PrintSide) => {
    const engine = engineRef.current;
    if (!engine || next === side) return;
    syncCurrentSide();
    setSide(next);
    setSelectedCount(0);
    await engine.setMockup(next, color);
    await engine.loadSide(designRef.current[next], resolveUrl);
    setImageCount(engine.imageCount());
  };

  const changeColor = async (next: ShirtColor) => {
    const engine = engineRef.current;
    if (!engine || next === color) return;
    setColor(next);
    designRef.current = { ...designRef.current, shirt_color: next };
    setDirty(true);
    await engine.setMockup(side, next);
  };

  // ---- 이미지 업로드 (spec §6.5) ----
  const handleFiles = async (files: FileList | null) => {
    const engine = engineRef.current;
    if (!engine || !files || files.length === 0) return;
    setBusy(true);
    setMessage(null);
    const errors: string[] = [];
    let added = 0;
    try {
      for (const file of Array.from(files)) {
        if (engine.imageCount() >= UPLOAD_LIMITS.maxImagesPerSide) {
          errors.push(`한 면에는 이미지를 최대 ${UPLOAD_LIMITS.maxImagesPerSide}개까지 넣을 수 있습니다.`);
          break;
        }
        const name = sanitizeDisplayName(file.name);
        const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
        const check = checkImageFile({ name: file.name, size: file.size, type: file.type, header });
        if (!check.ok) {
          errors.push(`${name}: ${check.error}`);
          continue;
        }
        let width = 0;
        let height = 0;
        try {
          const bitmap = await createImageBitmap(file); // 실제로 디코딩 가능한 이미지인지 확인
          width = bitmap.width;
          height = bitmap.height;
          bitmap.close();
        } catch {
          errors.push(`${name}: 손상되었거나 읽을 수 없는 이미지입니다.`);
          continue;
        }
        const dimError = checkImageDimensions(width, height);
        if (dimError) {
          errors.push(`${name}: ${dimError}`);
          continue;
        }
        const id = crypto.randomUUID();
        const blob = new Blob([file], { type: check.mimeType });
        const asset: DesignAsset = {
          id,
          blob,
          original_filename: name,
          safe_filename: createSafeFilename(id, check.mimeType),
          mime_type: check.mimeType,
          file_size: file.size,
          width,
          height,
        };
        const url = URL.createObjectURL(blob);
        assetsRef.current.set(id, { asset, url });
        await engine.addImage({ id, url, original_filename: name });
        added++;
      }
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setImageCount(engine.imageCount());
    }
    if (errors.length) setMessage({ type: "error", text: errors.join("\n") });
    else if (added) setMessage({ type: "info", text: "이미지를 추가했습니다. 드래그해서 위치와 크기를 조절하세요." });
  };

  // ---- 삭제 / 초기화 ----
  const deleteSelected = () => engineRef.current?.deleteSelected();

  const resetSide = () => {
    const label = PRINT_SIDES.find((s) => s.id === side)?.labelKo;
    if (!window.confirm(`${label} 디자인을 모두 지울까요?`)) return;
    engineRef.current?.clearImages();
    setImageCount(0);
  };

  const startNew = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (dirty && !window.confirm("저장하지 않은 변경 내용이 사라집니다. 새 디자인을 시작할까요?")) return;
    const id = newDesignId();
    designRef.current = createEmptyDesign(id, shirtType, color);
    setDesignId(id);
    setServerDesign(null);
    setDirty(false);
    engine.clearImages();
    setImageCount(0);
    setSelectedCount(0);
    setMessage(null);
  };

  // ---- 미리보기 / 저장 ----
  const renderPreviews = async (design: DesignData) => {
    const { renderPreview } = await import("@/lib/design-studio/engine");
    const [front, back] = await Promise.all(
      PRINT_SIDES.map((s) => renderPreview(design.shirt_type, s.id, design.shirt_color, design[s.id], resolveUrl)),
    );
    return { front, back };
  };

  const openPreview = async () => {
    setBusy(true);
    try {
      const { front, back } = await renderPreviews(syncCurrentSide());
      setPreview({
        front: front ? URL.createObjectURL(front) : null,
        back: back ? URL.createObjectURL(back) : null,
      });
    } catch {
      setMessage({ type: "error", text: "미리보기를 만들지 못했습니다." });
    } finally {
      setBusy(false);
    }
  };

  const closePreview = useCallback(() => {
    setPreview((p) => {
      if (p?.front) URL.revokeObjectURL(p.front);
      if (p?.back) URL.revokeObjectURL(p.back);
      return null;
    });
  }, []);

  const save = async () => {
    if (serverSave) return saveToServer();
    setBusy(true);
    setMessage(null);
    try {
      const design = syncCurrentSide();
      const { front, back } = await renderPreviews(design);
      const usedIds = new Set([...design.front.images, ...design.back.images].map((i) => i.asset_id));
      const assets = [...usedIds].map((id) => assetsRef.current.get(id)?.asset).filter((a): a is DesignAsset => !!a);
      await repo.save({ design, assets, frontPreview: front, backPreview: back });
      setDirty(false);
      await refreshSaved();
      setMessage({ type: "info", text: "디자인을 이 브라우저에 저장했습니다." });
    } catch (e) {
      const quota = e instanceof DOMException && e.name === "QuotaExceededError";
      setMessage({ type: "error", text: quota ? "브라우저 저장 공간이 부족합니다. 저장된 디자인을 정리해 주세요." : "디자인을 저장하지 못했습니다." });
    } finally {
      setBusy(false);
    }
  };

  const load = async (item: SavedDesign) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (dirty && !window.confirm("저장하지 않은 변경 내용이 사라집니다. 불러올까요?")) return;
    setBusy(true);
    setMessage(null);
    try {
      const design = item.design;
      const ids = [...new Set([...design.front.images, ...design.back.images].map((i) => i.asset_id))];
      const missing = ids.filter((id) => !assetsRef.current.has(id));
      for (const asset of await repo.getAssets(missing)) {
        assetsRef.current.set(asset.id, { asset, url: URL.createObjectURL(asset.blob) });
      }
      designRef.current = design;
      setDesignId(design.design_id);
      setServerDesign(null);
      setColor(design.shirt_color);
      setSide("front");
      setSelectedCount(0);
      await engine.setMockup("front", design.shirt_color);
      await engine.loadSide(design.front, resolveUrl);
      setImageCount(engine.imageCount());
      setDirty(false);
      const lost = ids.filter((id) => !assetsRef.current.has(id)).length;
      setMessage(
        lost
          ? { type: "error", text: `원본 이미지 ${lost}개를 찾을 수 없어 제외하고 불러왔습니다.` }
          : { type: "info", text: "저장된 디자인을 불러왔습니다." },
      );
    } catch {
      setMessage({ type: "error", text: "디자인을 불러오지 못했습니다." });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item: SavedDesign) => {
    if (!window.confirm("저장된 디자인을 삭제할까요? 되돌릴 수 없습니다.")) return;
    setBusy(true);
    try {
      await repo.remove(item.design.design_id);
      // 편집 중인 디자인을 지웠다면 같은 내용으로 새 디자인으로 분리
      if (item.design.design_id === designRef.current.design_id) {
        const id = newDesignId();
        designRef.current = { ...designRef.current, design_id: id };
        setDesignId(id);
        setDirty(true);
      }
      await refreshSaved();
    } catch {
      setMessage({ type: "error", text: "삭제하지 못했습니다." });
    } finally {
      setBusy(false);
    }
  };

  // ---- 내 계정(서버) 저장 / 불러오기 / 삭제 ----
  const saveToServer = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const design = syncCurrentSide();
      const usedIds = [...new Set([...design.front.images, ...design.back.images].map((i) => i.asset_id))];
      // 1) 아직 올리지 않은 원본 이미지 업로드 (spec §6.9 고객 원본 이미지)
      for (const id of usedIds) {
        const entry = assetsRef.current.get(id);
        if (!entry) throw new Error("원본 이미지를 찾을 수 없습니다. 이미지를 다시 업로드해 주세요.");
        if (!entry.serverId) entry.serverId = (await uploadFile(entry.asset.blob, entry.asset.original_filename, "design-original")).id;
      }
      // 2) 앞·뒷면 미리보기 업로드
      const { front, back } = await renderPreviews(design);
      const [fp, bp] = await Promise.all([
        front ? uploadFile(front, "front-preview.png", "design-preview", "front_preview") : null,
        back ? uploadFile(back, "back-preview.png", "design-preview", "back_preview") : null,
      ]);
      // 3) 디자인 JSON 저장 (asset_id 는 서버 파일 id)
      const remap = (s: SideDesign): SideDesign => ({ images: s.images.map((img) => ({ ...img, asset_id: assetsRef.current.get(img.asset_id)!.serverId! })) });
      const res = await saveDesignToServer(
        { shirt_type: design.shirt_type, shirt_color: design.shirt_color, front: remap(design.front), back: remap(design.back), frontPreviewAssetId: fp?.id ?? null, backPreviewAssetId: bp?.id ?? null },
        serverDesign?.id,
      );
      if (!res.ok) throw new Error(res.error);
      setServerDesign({ id: res.data.id, number: res.data.designNumber });
      setDirty(false);
      await refreshServer();
      setMessage({ type: "info", text: `디자인 번호 ${res.data.designNumber}(으)로 내 계정에 저장했습니다.` });
    } catch (e) {
      setMessage({ type: "error", text: e instanceof Error ? e.message : "디자인을 저장하지 못했습니다." });
    } finally {
      setBusy(false);
    }
  };

  const loadFromServer = useCallback(
    async (id: string, confirmDirty = true) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (confirmDirty && dirty && !window.confirm("저장하지 않은 변경 내용이 사라집니다. 불러올까요?")) return;
      setBusy(true);
      setMessage(null);
      try {
        const res = await loadServerDesign(id);
        if (!res.ok) throw new Error(res.error);
        for (const a of res.data.assets) {
          if (assetsRef.current.get(a.id)?.serverId) continue;
          const blob = await (await fetch(a.url)).blob();
          assetsRef.current.set(a.id, {
            asset: { id: a.id, blob, original_filename: a.originalFilename, safe_filename: "", mime_type: blob.type, file_size: blob.size, width: 0, height: 0 },
            url: URL.createObjectURL(blob),
            serverId: a.id,
          });
        }
        const design = parseDesignData({ design_id: newDesignId(), shirt_type: res.data.shirtType, shirt_color: res.data.shirtColor, canvas_version: 1, front: res.data.front, back: res.data.back });
        if (!design) throw new Error("디자인 데이터를 읽을 수 없습니다.");
        designRef.current = design;
        setDesignId(design.design_id);
        setServerDesign({ id: res.data.id, number: res.data.designNumber });
        setColor(design.shirt_color);
        setSide("front");
        setSelectedCount(0);
        await engine.setMockup("front", design.shirt_color);
        await engine.loadSide(design.front, resolveUrl);
        setImageCount(engine.imageCount());
        setDirty(false);
        setMessage({
          type: "info",
          text: res.data.status === "approved" ? `${res.data.designNumber} — 최종 승인된 디자인은 수정할 수 없습니다. 새 디자인으로 저장하려면 '새 디자인 시작' 후 작업해 주세요.` : `${res.data.designNumber} 디자인을 불러왔습니다.`,
        });
      } catch (e) {
        setMessage({ type: "error", text: e instanceof Error ? e.message : "디자인을 불러오지 못했습니다." });
      } finally {
        setBusy(false);
      }
    },
    [dirty, resolveUrl],
  );

  const removeFromServer = async (id: string) => {
    if (!window.confirm("계정에 저장된 디자인을 삭제할까요? 되돌릴 수 없습니다.")) return;
    setBusy(true);
    const res = await deleteServerDesign(id);
    setBusy(false);
    if (!res.ok) return setMessage({ type: "error", text: res.error });
    if (serverDesign?.id === id) {
      setServerDesign(null);
      setDirty(true);
    }
    await refreshServer();
  };

  // 로그인 상태가 확인되면 계정 디자인 목록 로드 + ?design=<id> 로 열기 (마이페이지에서 이동)
  useEffect(() => {
    if (!ready || !loggedIn) return;
    void (async () => {
      await refreshServer();
      const param = new URLSearchParams(window.location.search).get("design");
      if (param && !openedFromParam.current) {
        openedFromParam.current = true;
        await loadFromServer(param, false);
      }
    })();
  }, [ready, loggedIn, refreshServer, loadFromServer]);

  const disabled = !ready || busy || sessionPending;
  const isSavedDesign = serverSave ? !!serverDesign : saved.some((s) => s.design.design_id === designId);

  return (
    // minmax(0,1fr): 캔버스 원래 폭(600px)이 열을 늘리지 않도록 — 모바일에서 화면 폭에 맞춰 축소
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
      {/* 캔버스 */}
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-sub">
          <span>
            {SHIRT_TYPES[shirtType].label} · {PRINT_SIDES.find((s) => s.id === side)?.labelKo}
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-block h-px w-5 border-t border-dashed border-accent" aria-hidden />
            인쇄 가능 영역
          </span>
        </div>
        <div ref={containerRef} className="relative mx-auto w-full max-w-[640px] touch-none select-none overflow-hidden rounded-[2rem] bg-background">
          <canvas ref={canvasElRef} aria-label="티셔츠 디자인 편집 캔버스" />
          {!ready && (
            <div className="absolute inset-0 flex aspect-[6/7] items-center justify-center text-sm text-sub">편집기를 불러오는 중…</div>
          )}
        </div>
        <p className="text-center text-xs text-sub">
          이미지를 드래그해 이동하고, 모서리로 크기를, 위쪽 핸들로 회전을 조절하세요. 인쇄 가능 영역 밖으로는 나갈 수 없습니다.
        </p>
      </div>

      {/* 도구 패널 */}
      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-[0.15em] text-primary">인쇄 면</h2>
          <div role="tablist" aria-label="인쇄 면" className="grid grid-cols-2 gap-1 rounded-full border border-primary/10 bg-secondary p-1">
            {PRINT_SIDES.map((s) => {
              const active = s.id === side;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={disabled}
                  onClick={() => void changeSide(s.id)}
                  className={`h-11 rounded-full text-sm tracking-[0.08em] transition-colors disabled:opacity-50 ${
                    active ? "bg-primary text-secondary" : "text-sub hover:text-primary"
                  }`}
                >
                  {s.label} <span className="text-xs">{s.labelKo}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-[0.15em] text-primary">티셔츠 색상</h2>
          <div className="flex gap-3">
            {SHIRT_COLORS.map((c) => {
              const active = c.id === color;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={active}
                  disabled={disabled}
                  onClick={() => void changeColor(c.id)}
                  className={`flex h-12 items-center gap-2.5 rounded-full border px-5 text-sm disabled:opacity-50 ${
                    active ? "border-primary text-primary" : "border-line text-sub hover:text-primary"
                  } bg-secondary`}
                >
                  <span className="h-5 w-5 rounded-full border border-line" style={{ background: c.swatch }} aria-hidden />
                  {c.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-[0.15em] text-primary">이미지</h2>
          <input
            ref={fileInputRef}
            type="file"
            accept={UPLOAD_ACCEPT}
            multiple
            className="sr-only"
            id="design-upload"
            disabled={disabled}
            onChange={(e) => void handleFiles(e.target.files)}
          />
          <label
            htmlFor="design-upload"
            className={`flex h-14 cursor-pointer items-center justify-center rounded-full bg-primary text-sm font-medium text-secondary transition-colors hover:bg-[#34322d] ${
              disabled ? "pointer-events-none opacity-50" : ""
            }`}
          >
            이미지 업로드
          </label>
          <p className="text-xs leading-relaxed text-sub">
            PNG · JPG · JPEG · WebP / 파일당 최대 {UPLOAD_LIMITS.maxBytes / 1024 / 1024}MB / 가로·세로 {UPLOAD_LIMITS.minDimension}~
            {UPLOAD_LIMITS.maxDimension}px / 한 면 최대 {UPLOAD_LIMITS.maxImagesPerSide}개
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled || selectedCount === 0}
              onClick={deleteSelected}
              className="h-11 rounded-[1.5rem] border border-primary/10 bg-secondary text-sm text-primary hover:border-primary disabled:opacity-40"
            >
              선택 이미지 삭제
            </button>
            <button
              type="button"
              disabled={disabled || imageCount === 0}
              onClick={resetSide}
              className="h-11 rounded-[1.5rem] border border-primary/10 bg-secondary text-sm text-primary hover:border-primary disabled:opacity-40"
            >
              이 면 초기화
            </button>
          </div>
        </section>

        {message && (
          <p
            role={message.type === "error" ? "alert" : "status"}
            className={`whitespace-pre-line rounded-2xl px-4 py-3 text-sm ${message.type === "error" ? "bg-red-50 text-red-700" : "bg-secondary text-primary"}`}
          >
            {message.text}
          </p>
        )}

        <section className="flex flex-col gap-2 border-t border-primary/10 pt-8">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => void openPreview()}
              className="rounded-full h-12 border border-primary text-sm font-medium text-primary hover:bg-primary hover:text-secondary disabled:opacity-40"
            >
              미리보기
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => void save()}
              className="rounded-full h-12 bg-primary text-sm font-medium text-secondary hover:opacity-80 disabled:opacity-40"
            >
              {isSavedDesign ? "변경 내용 저장" : serverSave ? "내 계정에 저장" : "디자인 저장"}
            </button>
          </div>
          <button type="button" disabled={disabled} onClick={() => void startNew()} className="h-10 text-sm text-sub hover:text-primary disabled:opacity-40">
            새 디자인 시작
          </button>
          <p className="text-xs leading-relaxed text-sub">
            {dirty ? "저장하지 않은 변경 내용이 있습니다. " : ""}
            {loggedIn && !uploadsEnabled ? (
              <>현재 계정 저장을 사용할 수 없어 이 브라우저에 저장됩니다.</>
            ) : loggedIn ? (
              <>디자인은 내 계정에 저장되며 다른 기기에서도 불러올 수 있습니다.{serverDesign && <> 현재 디자인 <strong className="text-primary">{serverDesign.number}</strong></>}</>
            ) : (
              <>
                로그인하지 않으면 디자인은 이 브라우저에만 저장됩니다.{" "}
                <Link href="/login?redirect=/design-studio" className="text-primary underline-offset-4 hover:underline">로그인</Link>하면 내 계정에 저장되어 견적 문의에 연결할 수 있습니다.
              </>
            )}
          </p>
        </section>

        {serverDesign && (
          <Link href={`/quote?design=${serverDesign.id}`} className="rounded-full flex h-12 items-center justify-center border border-primary text-sm font-medium text-primary hover:bg-primary hover:text-secondary">
            이 디자인으로 견적 문의
          </Link>
        )}

        {loggedIn && <ServerDesigns items={serverList} currentId={serverDesign?.id ?? null} busy={disabled} onLoad={(id) => void loadFromServer(id)} onDelete={(id) => void removeFromServer(id)} />}

        {(!serverSave || saved.length > 0) && (
          <SavedDesigns items={saved} currentId={designId} busy={disabled} onLoad={(i) => void load(i)} onDelete={(i) => void remove(i)} />
        )}

        <PrintNotice />
      </div>

      {preview && <PreviewModal urls={preview} onClose={closePreview} />}
    </div>
  );
}
