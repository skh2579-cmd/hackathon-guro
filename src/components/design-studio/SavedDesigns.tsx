"use client";

import { useEffect, useMemo } from "react";
import { SHIRT_COLORS } from "@/constants/design-studio";
import { countImages } from "@/lib/design-studio/serialize";
import type { SavedDesign } from "@/types/design";

type SavedDesignsProps = {
  items: SavedDesign[];
  currentId: string;
  busy: boolean;
  onLoad: (item: SavedDesign) => void;
  onDelete: (item: SavedDesign) => void;
};

const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "short", timeStyle: "short" });

export function SavedDesigns({ items, currentId, busy, onLoad, onDelete }: SavedDesignsProps) {
  // 썸네일용 object URL — 목록이 바뀌면 해제
  const thumbs = useMemo(
    () => new Map(items.map((item) => [item.design.design_id, item.front_preview ? URL.createObjectURL(item.front_preview) : null])),
    [items],
  );
  useEffect(() => () => thumbs.forEach((url) => url && URL.revokeObjectURL(url)), [thumbs]);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold tracking-[0.15em] text-primary">저장된 디자인</h2>
        <span className="text-xs text-sub">{items.length}개</span>
      </div>
      {items.length === 0 ? (
        <p className="rounded-[1.5rem] border border-dashed border-primary/15 px-4 py-6 text-center text-sm text-sub">저장된 디자인이 없습니다.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const id = item.design.design_id;
            const current = id === currentId;
            const thumb = thumbs.get(id);
            const color = SHIRT_COLORS.find((c) => c.id === item.design.shirt_color)?.label ?? item.design.shirt_color;
            return (
              <li key={id} className={`flex items-center gap-3 rounded-2xl border p-2 ${current ? "border-primary/40 bg-secondary" : "border-primary/10 bg-secondary"}`}>
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-background">
                  {thumb && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="truncate text-sm font-medium text-primary">
                    {color} 티셔츠 · 이미지 {countImages(item.design)}개
                  </p>
                  <p className="text-xs text-sub">{dateFormat.format(new Date(item.updated_at))}</p>
                  {current && <p className="text-[11px] text-accent">편집 중</p>}
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onLoad(item)}
                    className="rounded-full h-8 border border-primary px-3 text-xs text-primary hover:bg-primary hover:text-secondary disabled:opacity-40"
                  >
                    불러오기
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDelete(item)}
                    className="rounded-full h-8 px-3 text-xs text-sub hover:text-primary disabled:opacity-40"
                  >
                    삭제
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
