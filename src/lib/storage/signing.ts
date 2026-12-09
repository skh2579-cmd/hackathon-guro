// 서명된 URL 토큰 (spec §11.4). 저장소 종류와 무관한 순수 함수 — 단위 테스트 대상.
import { createHmac, timingSafeEqual } from "node:crypto";

/** 저장소 키 규칙: 영문/숫자/-/_/. 로 된 경로 조각을 / 로 연결. 상위 경로(..)·절대 경로 금지 */
const SEGMENT = /^[A-Za-z0-9_-][A-Za-z0-9._-]{0,127}$/;

export function isValidStorageKey(key: string): boolean {
  if (key.length === 0 || key.length > 512) return false;
  return key.split("/").every((seg) => SEGMENT.test(seg) && seg !== "." && seg !== "..");
}

export function assertValidStorageKey(key: string): void {
  if (!isValidStorageKey(key)) throw new Error("잘못된 파일 경로입니다.");
}

function sign(secret: string, key: string, expiresAt: number): string {
  return createHmac("sha256", secret).update(`${key}\n${expiresAt}`).digest("base64url");
}

export function createSignature(secret: string, key: string, expiresAt: number) {
  assertValidStorageKey(key);
  return { key, expires: expiresAt, signature: sign(secret, key, expiresAt) };
}

export function verifySignature(secret: string, key: string, expiresAt: number, signature: string, now = Date.now()): boolean {
  if (!isValidStorageKey(key) || !Number.isFinite(expiresAt) || expiresAt < now) return false;
  const expected = Buffer.from(sign(secret, key, expiresAt));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
