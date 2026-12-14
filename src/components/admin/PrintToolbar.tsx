"use client";
// 문서 인쇄 화면 위쪽 도구 — 부가세 표시 방식 선택, 인쇄·PDF 저장 (인쇄물에는 나오지 않음)

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { VAT_MODE_LABELS, VAT_MODES, type VatMode } from "@/lib/money";

export function PrintToolbar({ backHref, backLabel, vat, warning }: { backHref: string; backLabel: string; vat: VatMode; warning?: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <div className="mx-auto mb-6 flex w-full max-w-[210mm] flex-col gap-3 print:hidden">
      <div className="flex flex-wrap items-center gap-3 border border-line bg-secondary px-4 py-3 text-sm">
        <Link href={backHref} className="text-sub hover:text-primary">
          ← {backLabel}
        </Link>
        <div role="radiogroup" aria-label="부가세 표시" className="ml-auto flex flex-wrap gap-1.5">
          {VAT_MODES.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={vat === m}
              onClick={() => router.replace(`${pathname}?vat=${m}`, { scroll: false })}
              className={`border px-3 py-1.5 text-xs ${vat === m ? "border-primary bg-primary text-secondary" : "border-line bg-background text-sub hover:text-primary"}`}
            >
              {VAT_MODE_LABELS[m]}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => window.print()} className="h-9 bg-primary px-4 text-xs font-medium text-secondary hover:opacity-80">
          인쇄 · PDF 저장
        </button>
      </div>
      <p className="text-xs text-sub">인쇄 창에서 대상을 &lsquo;PDF로 저장&rsquo;으로 고르면 PDF 파일로 저장됩니다. 머리글·바닥글은 끄고, 용지는 A4로 맞춰 주세요.</p>
      {warning && <p className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">{warning}</p>}
    </div>
  );
}
