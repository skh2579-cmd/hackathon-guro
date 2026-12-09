import { describe, expect, it } from "vitest";
import {
  checkImageDimensions,
  checkImageFile,
  createSafeFilename,
  detectImageType,
  getExtension,
  sanitizeDisplayName,
} from "./image-upload";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);
const GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]);
const TEXT = new TextEncoder().encode("<svg onload=alert(1)>");

const file = (name: string, header: Uint8Array, type = "", size = 1000) => ({ name, header, type, size });

describe("detectImageType", () => {
  it("PNG/JPEG/WebP 판별", () => {
    expect(detectImageType(PNG)).toBe("image/png");
    expect(detectImageType(JPEG)).toBe("image/jpeg");
    expect(detectImageType(WEBP)).toBe("image/webp");
  });
  it("그 외 형식은 null", () => {
    expect(detectImageType(GIF)).toBeNull();
    expect(detectImageType(TEXT)).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
  });
});

describe("checkImageFile", () => {
  it("정상 파일 통과", () => {
    expect(checkImageFile(file("logo.PNG", PNG, "image/png"))).toMatchObject({ ok: true, mimeType: "image/png" });
    expect(checkImageFile(file("photo.jpeg", JPEG, "image/jpeg"))).toMatchObject({ ok: true });
    expect(checkImageFile(file("photo.jpg", JPEG))).toMatchObject({ ok: true });
    expect(checkImageFile(file("art.webp", WEBP, "image/webp"))).toMatchObject({ ok: true });
  });
  it.each([
    ["허용되지 않은 확장자", file("anim.gif", GIF, "image/gif")],
    ["확장자 없음", file("logo", PNG)],
    ["이미지로 위장한 텍스트", file("evil.png", TEXT, "image/png")],
    ["확장자와 실제 형식 불일치", file("photo.png", JPEG)],
    ["선언된 MIME 불일치", file("logo.png", PNG, "image/jpeg")],
    ["빈 파일", file("logo.png", PNG, "image/png", 0)],
    ["15MB 초과", file("logo.png", PNG, "image/png", 15 * 1024 * 1024 + 1)],
  ])("거부: %s", (_, input) => {
    expect(checkImageFile(input).ok).toBe(false);
  });
  it("15MB 정확히는 허용", () => {
    expect(checkImageFile(file("logo.png", PNG, "image/png", 15 * 1024 * 1024)).ok).toBe(true);
  });
});

describe("이미지 크기·파일명", () => {
  it("크기 검증", () => {
    expect(checkImageDimensions(1000, 800)).toBeNull();
    expect(checkImageDimensions(99, 800)).not.toBeNull();
    expect(checkImageDimensions(8001, 800)).not.toBeNull();
    expect(checkImageDimensions(0, 0)).not.toBeNull();
  });
  it("안전한 파일명은 원본 이름을 쓰지 않음", () => {
    expect(createSafeFilename("abc-123", "image/jpeg")).toBe("abc-123.jpg");
    expect(createSafeFilename("../../etc/passwd", "image/png")).toBe("etcpasswd.png");
  });
  it("표시용 파일명 정리", () => {
    expect(sanitizeDisplayName("C:\\fakepath\\my<logo>.png")).toBe("mylogo.png");
    expect(sanitizeDisplayName("   ")).toBe("image");
    expect(sanitizeDisplayName("a".repeat(200))).toHaveLength(80);
  });
  it("확장자 추출", () => {
    expect(getExtension("a.b.PNG")).toBe("png");
    expect(getExtension(".png")).toBe("");
  });
});
