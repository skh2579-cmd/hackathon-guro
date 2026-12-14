// 견적서·거래명세서 금액 표시 — 한글 금액, 부가세 계산

const DIGITS = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const SMALL = ["", "십", "백", "천"];
const LARGE = ["", "만", "억", "조"];

/** 300000 → "삼십만", 1234567 → "일백이십삼만사천오백육십칠" (서식상 '일백', '일천'처럼 1도 적는다) */
export function amountToKorean(amount: number): string {
  if (!Number.isInteger(amount) || amount < 0) throw new Error("금액은 0 이상의 정수여야 합니다.");
  if (amount === 0) return "영";
  let out = "";
  let group = 0;
  let n = amount;
  while (n > 0) {
    const chunk = n % 10000;
    if (chunk > 0) {
      let part = "";
      let c = chunk;
      for (let i = 0; c > 0; i++, c = Math.floor(c / 10)) {
        const d = c % 10;
        if (d) part = DIGITS[d] + SMALL[i] + part;
      }
      out = part + LARGE[group] + out;
    }
    n = Math.floor(n / 10000);
    group++;
  }
  return out;
}

/** 부가세 표시 방식 — 포함: 금액이 합계 / 별도: 금액이 공급가액 / 표시 안 함 */
export type VatMode = "included" | "excluded" | "none";
export const VAT_MODES: VatMode[] = ["included", "excluded", "none"];
export const VAT_MODE_LABELS: Record<VatMode, string> = { included: "부가세 포함", excluded: "부가세 별도", none: "부가세 표시 안 함" };

export type VatSplit = { supply: number; tax: number | null; total: number };

export function splitVat(amount: number, mode: VatMode): VatSplit {
  if (mode === "none") return { supply: amount, tax: null, total: amount };
  if (mode === "excluded") {
    const tax = Math.round(amount * 0.1);
    return { supply: amount, tax, total: amount + tax };
  }
  const supply = Math.round(amount / 1.1);
  return { supply, tax: amount - supply, total: amount };
}

/** 여러 줄 합계 */
export function sumVat(lines: VatSplit[]): VatSplit {
  const hasTax = lines.some((l) => l.tax !== null);
  return lines.reduce<VatSplit>((acc, l) => ({ supply: acc.supply + l.supply, tax: hasTax ? (acc.tax ?? 0) + (l.tax ?? 0) : null, total: acc.total + l.total }), { supply: 0, tax: hasTax ? 0 : null, total: 0 });
}

export const parseVatMode = (v: unknown): VatMode => (VAT_MODES.includes(v as VatMode) ? (v as VatMode) : "included");
