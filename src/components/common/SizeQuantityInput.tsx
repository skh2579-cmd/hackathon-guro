"use client";
// 사이즈별 수량 입력 — 어른 사이즈는 항상, 아동 사이즈는 버튼으로 펼침. 합계를 함께 보여준다.

import { useState } from "react";
import { ADULT_SIZES, KIDS_SIZES, sizeLabel } from "@/lib/sizes";

/** 입력 칸 값 (빈 칸은 "") */
export type SizeInputValue = Record<string, string>;

export const sizeInputTotal = (v: SizeInputValue) =>
  Object.values(v).reduce((sum, x) => {
    const n = Number(x);
    return Number.isInteger(n) && n > 0 ? sum + n : sum;
  }, 0);

export const toSizeInputValue = (s: Record<string, number> | null): SizeInputValue => Object.fromEntries(Object.entries(s ?? {}).map(([k, n]) => [k, String(n)]));

function SizeCell({ idPrefix, size, value, onChange }: { idPrefix: string; size: string; value: string; onChange: (v: string) => void }) {
  const id = `${idPrefix}-${size}`;
  return (
    <label htmlFor={id} className="flex flex-col items-center gap-1.5">
      <span className="text-xs font-medium text-sub">{size}</span>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={100000}
        aria-label={`${sizeLabel(size)} 수량`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0"
        className="h-11 w-full min-w-0 rounded-xl border border-transparent bg-secondary px-1 text-center text-[15px] text-primary shadow-inset outline-none placeholder:text-sub/40 focus:border-primary/40"
      />
    </label>
  );
}

export function SizeQuantityInput({ idPrefix, value, onChange }: { idPrefix: string; value: SizeInputValue; onChange: (v: SizeInputValue) => void }) {
  const hasKids = KIDS_SIZES.some((s) => value[s]);
  const [showKids, setShowKids] = useState(hasKids);
  const set = (size: string) => (v: string) => onChange({ ...value, [size]: v });
  const total = sizeInputTotal(value);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {ADULT_SIZES.map((s) => (
          <SizeCell key={s} idPrefix={idPrefix} size={s} value={value[s] ?? ""} onChange={set(s)} />
        ))}
      </div>
      {(showKids || hasKids) && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-sub">아동 사이즈 (호)</p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {KIDS_SIZES.map((s) => (
              <SizeCell key={s} idPrefix={idPrefix} size={s} value={value[s] ?? ""} onChange={set(s)} />
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        {!showKids && !hasKids ? (
          <button type="button" onClick={() => setShowKids(true)} className="text-sub underline-offset-4 hover:text-primary hover:underline">
            + 아동 사이즈
          </button>
        ) : (
          <span />
        )}
        <span className="text-primary">
          합계 <strong data-testid={`${idPrefix}-total`}>{total.toLocaleString("ko-KR")}</strong>장
        </span>
      </div>
    </div>
  );
}
