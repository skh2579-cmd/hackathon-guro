// 사이즈별 수량 — 견적 폼, 서버 검증, 화면·메일 표시 공통
import { ValidationError } from "@/lib/validations/common";

export const ADULT_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;
/** 아동 사이즈 (호수) */
export const KIDS_SIZES = ["90", "100", "110", "120", "130", "140", "150"] as const;
export const ALL_SIZES: readonly string[] = [...ADULT_SIZES, ...KIDS_SIZES];

export type SizeQuantities = Record<string, number>;

const MAX_PER_SIZE = 100_000;

export const isKidsSize = (size: string) => (KIDS_SIZES as readonly string[]).includes(size);
export const sizeLabel = (size: string) => (isKidsSize(size) ? `${size}(아동)` : size);

/**
 * 입력값 검증 → 0 은 뺀다. 하나도 없으면 null (사이즈 미정). 폼에서 오는 문자열("5")도 받는다.
 * ⚠️ 객체 키 순서는 믿을 수 없다 (JS 는 "110" 같은 숫자 키를 앞으로, DB JSONB 도 순서를 바꿈) — 표시할 때는 sizeEntries 사용
 */
export function parseSizeQuantities(input: unknown): SizeQuantities | null {
  if (input === null || input === undefined) return null;
  if (typeof input !== "object" || Array.isArray(input)) throw new ValidationError("사이즈별 수량 형식이 올바르지 않습니다.");
  const out: SizeQuantities = {};
  for (const [size, raw] of Object.entries(input as Record<string, unknown>)) {
    if (!ALL_SIZES.includes(size)) throw new ValidationError(`알 수 없는 사이즈입니다: ${size}`);
    if (raw === "" || raw === null || raw === undefined) continue;
    const n = typeof raw === "number" ? raw : Number(String(raw).trim());
    if (!Number.isInteger(n) || n < 0 || n > MAX_PER_SIZE) throw new ValidationError(`${sizeLabel(size)} 수량은 0 이상의 정수로 입력해 주세요.`);
    if (n > 0) out[size] = n;
  }
  return Object.keys(out).length ? out : null;
}

/** DB(JSON)에서 읽은 값을 안전하게 — 형식이 이상하면 null */
export function readSizeQuantities(json: unknown): SizeQuantities | null {
  try {
    return parseSizeQuantities(json);
  } catch {
    return null;
  }
}

export const sizeTotal = (s: SizeQuantities | null) => (s ? Object.values(s).reduce((a, b) => a + b, 0) : 0);

/** 사이즈 순서(XS → 3XL → 아동 90 → 150)대로 [사이즈, 수량] */
export function sizeEntries(s: SizeQuantities | null): [string, number][] {
  return s ? ALL_SIZES.filter((size) => s[size]).map((size) => [size, s[size]]) : [];
}

/** "S 5 · M 10 · 110(아동) 3" (사이즈 미정이면 빈 문자열) */
export function formatSizes(json: unknown): string {
  return sizeEntries(readSizeQuantities(json))
    .map(([size, n]) => `${sizeLabel(size)} ${n.toLocaleString("ko-KR")}`)
    .join(" · ");
}
