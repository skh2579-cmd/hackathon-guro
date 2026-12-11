"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminDeletePortfolio, adminFinishPortfolioUpload, adminSavePortfolio, adminStartPortfolioUpload } from "@/app/actions/admin";
import { Field, FormMessage, Select, TextArea, TextInput } from "@/components/common/form";
import { PORTFOLIO_CATEGORIES } from "@/constants/portfolio";
import { acceptAttribute, checkUploadRequest } from "@/lib/validations/upload-policy";

export type PortfolioRow = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  imagePath: string;
  isVisible: boolean;
  isSample: boolean;
  displayOrder: number;
};

type Draft = Omit<PortfolioRow, "id" | "description" | "displayOrder"> & { id: string | null; description: string; displayOrder: string };

const empty = (order: number): Draft => ({ id: null, title: "", description: "", category: PORTFOLIO_CATEGORIES[0], imagePath: "", isVisible: true, isSample: false, displayOrder: String(order) });

/** 포트폴리오 관리 (spec §9.9) — 등록·이미지 업로드·노출·순서·수정·삭제 */
export function PortfolioManager({ items, uploadsEnabled }: { items: PortfolioRow[]; uploadsEnabled: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const edit = (row: PortfolioRow) => {
    setMsg(null);
    setDraft({ ...row, description: row.description ?? "", displayOrder: String(row.displayOrder) });
  };

  const upload = async (file: File) => {
    const invalid = checkUploadRequest("portfolio-image", file.name, file.size);
    if (invalid) return setMsg({ type: "error", text: invalid });
    setUploading(true);
    setMsg(null);
    try {
      const start = await adminStartPortfolioUpload({ filename: file.name, size: file.size, contentType: file.type });
      if (!start.ok) throw new Error(start.error);
      const res = await fetch(start.data.upload.url, { method: "PUT", headers: start.data.upload.headers, body: file });
      if (!res.ok) throw new Error("이미지를 업로드하지 못했습니다.");
      const done = await adminFinishPortfolioUpload({ key: start.data.key, filename: file.name });
      if (!done.ok) throw new Error(done.error);
      setDraft((d) => (d ? { ...d, imagePath: done.data.url, isSample: false } : d));
    } catch (e) {
      setMsg({ type: "error", text: e instanceof Error ? e.message : "업로드하지 못했습니다." });
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setPending(true);
    setMsg(null);
    const res = await adminSavePortfolio(draft.id, {
      title: draft.title,
      description: draft.description || null,
      category: draft.category,
      imagePath: draft.imagePath,
      isVisible: draft.isVisible,
      isSample: draft.isSample,
      displayOrder: Number(draft.displayOrder) || 0,
    });
    setPending(false);
    if (!res.ok) return setMsg({ type: "error", text: res.error });
    setMsg({ type: "success", text: "저장했습니다. 홈페이지에 바로 반영됩니다." });
    setDraft(null);
    router.refresh();
  };

  const toggle = async (row: PortfolioRow, patch: Partial<PortfolioRow>) => {
    const res = await adminSavePortfolio(row.id, { ...row, ...patch });
    if (!res.ok) return setMsg({ type: "error", text: res.error });
    router.refresh();
  };

  const remove = async (row: PortfolioRow) => {
    if (!window.confirm(`"${row.title}" 을(를) 삭제할까요? 업로드한 이미지도 함께 삭제됩니다.`)) return;
    const res = await adminDeletePortfolio(row.id);
    if (!res.ok) return setMsg({ type: "error", text: res.error });
    router.refresh();
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-sm text-sub">{items.length}개 · 표시 순서(작은 숫자 먼저)</p>
          <button type="button" onClick={() => { setMsg(null); setDraft(empty((items.at(-1)?.displayOrder ?? 0) + 1)); }} className="h-10 bg-primary px-4 text-sm text-secondary hover:opacity-80">
            + 새 포트폴리오
          </button>
        </div>
        {msg && !draft && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
        <ul className="flex flex-col gap-2">
          {items.map((row) => (
            <li key={row.id} className="flex items-center gap-3 border border-line bg-secondary p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={row.imagePath} alt="" className="h-20 w-16 shrink-0 bg-background object-cover" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="truncate text-sm font-medium text-primary">{row.title}</p>
                <p className="text-xs text-sub">
                  {row.category} · 순서 {row.displayOrder}
                  {row.isSample && <span className="ml-2 bg-primary/80 px-1.5 py-0.5 text-[10px] text-secondary">SAMPLE</span>}
                </p>
                <label className="flex items-center gap-1.5 text-xs text-sub">
                  <input type="checkbox" checked={row.isVisible} onChange={(e) => void toggle(row, { isVisible: e.target.checked })} className="accent-[#22211e]" />
                  홈페이지 노출
                </label>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <button type="button" onClick={() => edit(row)} className="h-8 border border-primary px-3 text-xs text-primary hover:bg-primary hover:text-secondary">수정</button>
                <button type="button" onClick={() => void remove(row)} className="h-8 px-3 text-xs text-sub hover:text-red-600">삭제</button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {draft && (
        <form onSubmit={save} className="flex flex-col gap-4 self-start border border-line bg-secondary p-5">
          <h2 className="text-sm font-semibold text-primary">{draft.id ? "포트폴리오 수정" : "새 포트폴리오"}</h2>
          <div className="flex gap-3">
            <div className="h-28 w-24 shrink-0 bg-background">
              {draft.imagePath && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={draft.imagePath} alt="" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="flex flex-col justify-center gap-2 text-xs text-sub">
              {uploadsEnabled ? (
                <label className={`inline-flex h-10 cursor-pointer items-center justify-center border border-primary px-4 text-sm text-primary hover:bg-primary hover:text-secondary ${uploading ? "pointer-events-none opacity-50" : ""}`}>
                  {uploading ? "업로드 중…" : "이미지 선택"}
                  <input type="file" accept={acceptAttribute("portfolio-image")} className="sr-only" data-testid="portfolio-file" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
                </label>
              ) : (
                <span>파일 저장소가 설정되지 않아 이미지를 올릴 수 없습니다.</span>
              )}
              <span>PNG · JPG · WebP / 최대 15MB</span>
            </div>
          </div>
          <Field label="제목" htmlFor="pf-title" required>
            <TextInput id="pf-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={100} />
          </Field>
          <Field label="설명" htmlFor="pf-desc">
            <TextArea id="pf-desc" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} maxLength={1000} className="min-h-20" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="카테고리" htmlFor="pf-cat">
              <Select id="pf-cat" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                {PORTFOLIO_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="표시 순서" htmlFor="pf-order">
              <TextInput id="pf-order" type="number" value={draft.displayOrder} onChange={(e) => setDraft({ ...draft, displayOrder: e.target.value })} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-primary">
            <input type="checkbox" checked={draft.isVisible} onChange={(e) => setDraft({ ...draft, isVisible: e.target.checked })} className="accent-[#22211e]" />
            홈페이지에 노출
          </label>
          <label className="flex items-center gap-2 text-sm text-primary">
            <input type="checkbox" checked={draft.isSample} onChange={(e) => setDraft({ ...draft, isSample: e.target.checked })} className="accent-[#22211e]" />
            테스트용 샘플 (화면에 SAMPLE 표시)
          </label>
          <p className="text-xs text-sub">실제 작업하지 않은 사례는 실제 고객 작업물처럼 표시하지 마세요 (spec §5.5).</p>
          {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
          <div className="flex gap-2">
            <button type="submit" disabled={pending || uploading || !draft.imagePath} className="h-11 flex-1 bg-primary text-sm font-medium text-secondary hover:opacity-80 disabled:opacity-40">
              {pending ? "저장 중…" : "저장"}
            </button>
            <button type="button" onClick={() => { setDraft(null); setMsg(null); }} className="h-11 px-4 text-sm text-sub hover:text-primary">취소</button>
          </div>
        </form>
      )}
    </div>
  );
}
