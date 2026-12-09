// 서버 측 공통 입력 검증 (폼 검증과 별개로 서비스에서 다시 확인)

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export function requireText(value: unknown, label: string, max = 200): string {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v) throw new ValidationError(`${label}을(를) 입력해 주세요.`);
  if (v.length > max) throw new ValidationError(`${label}은(는) ${max}자 이하로 입력해 주세요.`);
  return v;
}

export function optionalText(value: unknown, max = 2000): string | null {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v) return null;
  if (v.length > max) throw new ValidationError(`${max}자 이하로 입력해 주세요.`);
  return v;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function requireEmail(value: unknown): string {
  const v = requireText(value, "이메일", 254).toLowerCase();
  if (!EMAIL_RE.test(v)) throw new ValidationError("이메일 형식이 올바르지 않습니다.");
  return v;
}

/** 국내 전화번호: 숫자 9~11자리 (하이픈 허용) */
export function requirePhone(value: unknown): string {
  const v = requireText(value, "연락처", 20);
  const digits = v.replace(/[\s-]/g, "");
  if (!/^0\d{8,10}$/.test(digits)) throw new ValidationError("연락처 형식이 올바르지 않습니다.");
  return v;
}

export function requirePositiveInt(value: unknown, label: string, max = 1_000_000): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) throw new ValidationError(`${label}은(는) 1 이상 ${max.toLocaleString()} 이하의 정수여야 합니다.`);
  return n;
}

export function optionalAmount(value: unknown, label: string): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 10_000_000_000) throw new ValidationError(`${label}이(가) 올바르지 않습니다.`);
  return n;
}

export function requireOneOf<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  if (typeof value !== "string" || !(allowed as readonly string[]).includes(value)) {
    throw new ValidationError(`${label} 값이 올바르지 않습니다.`);
  }
  return value as T;
}
