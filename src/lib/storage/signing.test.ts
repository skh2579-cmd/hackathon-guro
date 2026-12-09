import { describe, expect, it } from "vitest";
import { createSignature, isValidStorageKey, verifySignature } from "./signing";

const SECRET = "test-secret";

describe("저장소 키 검증", () => {
  it.each(["designs/abc/original-1.png", "a.png", "user_1/x-y.webp"])("허용: %s", (k) => expect(isValidStorageKey(k)).toBe(true));
  it.each(["", "../etc/passwd", "a/../../b", "/abs/path", "a//b", "a\b", ".hidden", "a/./b", "한글.png"])("거부: %s", (k) =>
    expect(isValidStorageKey(k)).toBe(false),
  );
});

describe("서명된 URL", () => {
  const now = 1_000_000;
  const { key, expires, signature } = createSignature(SECRET, "designs/a.png", now + 60_000);

  it("올바른 서명은 통과", () => expect(verifySignature(SECRET, key, expires, signature, now)).toBe(true));
  it("만료되면 거부", () => expect(verifySignature(SECRET, key, expires, signature, now + 60_001)).toBe(false));
  it("다른 파일 키로 재사용 불가", () => expect(verifySignature(SECRET, "designs/b.png", expires, signature, now)).toBe(false));
  it("만료 시간 조작 불가", () => expect(verifySignature(SECRET, key, expires + 999_999, signature, now)).toBe(false));
  it("다른 비밀키로 만든 서명 거부", () => {
    const forged = createSignature("other", key, expires);
    expect(verifySignature(SECRET, key, expires, forged.signature, now)).toBe(false);
  });
  it("잘못된 키에는 서명 생성 불가", () => expect(() => createSignature(SECRET, "../x", expires)).toThrow());
});
