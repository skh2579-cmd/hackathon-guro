"use client";

import Link from "next/link";
import type { ServerDesignSummary } from "@/app/actions/designs";
import { SHIRT_COLORS } from "@/constants/design-studio";

type Props = {
  items: ServerDesignSummary[];
  currentId: string | null;
  busy: boolean;
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
};

const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "short", timeStyle: "short" });

/** 내 계정(서버)에 저장된 디자인 목록 */
export function ServerDesigns({ items, currentId, busy, onLoad, onDelete }: Props) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold tracking-[0.15em] text-primary">내 계정에 저장된 디자인</h2>
        <Link href="/mypage/designs" className="text-xs text-sub hover:text-primary">
          {items.length}개 · 마이페이지 →
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="rounded-[1.5rem] border border-dashed border-primary/15 px-4 py-6 text-center text-sm text-sub">계정에 저장된 디자인이 없습니다.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const current = item.id === currentId;
            const color = SHIRT_COLORS.find((c) => c.id === item.shirtColor)?.label ?? item.shirtColor;
            return (
              <li key={item.id} className={`flex items-center gap-3 rounded-2xl border bg-secondary p-2 ${current ? "border-primary/40" : "border-primary/10"}`}>
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-background">
                  {item.previewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.previewUrl} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="truncate text-sm font-medium text-primary">{item.designNumber}</p>
                  <p className="text-xs text-sub">
                    {color} · 이미지 {item.imageCount}개
                  </p>
                  <p className="text-xs text-sub">{dateFormat.format(new Date(item.updatedAt))}</p>
                  {current && <p className="text-[11px] text-accent">편집 중</p>}
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onLoad(item.id)}
                    className="rounded-full h-8 border border-primary px-3 text-xs text-primary hover:bg-primary hover:text-secondary disabled:opacity-40"
                  >
                    불러오기
                  </button>
                  <button type="button" disabled={busy} onClick={() => onDelete(item.id)} className="rounded-full h-8 px-3 text-xs text-sub hover:text-primary disabled:opacity-40">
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
