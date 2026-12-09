import { describe, expect, it } from "vitest";
import { buildStorageKey, checkUploadedFile, checkUploadRequest, detectFileType } from "./upload-policy";

const bytes = (s: string | number[]) => (typeof s === "string" ? new TextEncoder().encode(s.padEnd(16, " ")) : new Uint8Array([...s, ...Array(16).fill(0)]));
const PNG = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PDF = bytes("%PDF-1.7");
const PSD = bytes("8BPS");
const EPS = bytes("%!PS-Adobe-3.0");

describe("detectFileType", () => {
  it("이미지·PDF·PSD·PostScript", () => {
    expect(detectFileType(PNG)).toBe("image/png");
    expect(detectFileType(PDF)).toBe("application/pdf");
    expect(detectFileType(PSD)).toBe("image/vnd.adobe.photoshop");
    expect(detectFileType(EPS)).toBe("application/postscript");
    expect(detectFileType(bytes("<html>"))).toBeNull();
  });
});

describe("업로드 정책", () => {
  it("디자인 원본은 이미지만", () => {
    expect(checkUploadRequest("design-original", "a.png", 100)).toBeNull();
    expect(checkUploadRequest("design-original", "a.pdf", 100)).not.toBeNull();
  });
  it("견적 첨부는 PDF·AI·PSD 허용", () => {
    expect(checkUploadedFile("quote-attachment", "logo.ai", 100, PDF)).toEqual({ ok: true, mimeType: "application/pdf" });
    expect(checkUploadedFile("quote-attachment", "logo.ai", 100, EPS)).toEqual({ ok: true, mimeType: "application/postscript" });
    expect(checkUploadedFile("quote-attachment", "art.psd", 100, PSD).ok).toBe(true);
    expect(checkUploadedFile("quote-attachment", "doc.pdf", 100, PDF).ok).toBe(true);
  });
  it.each([
    ["위장 파일", "quote-attachment", "evil.pdf", bytes("<script>")],
    ["확장자 불일치", "quote-attachment", "photo.psd", PNG],
    ["미리보기는 PNG 만", "design-preview", "p.pdf", PDF],
    ["허용 안 된 확장자", "quote-attachment", "run.exe", PDF],
  ] as const)("거부: %s", (_, purpose, name, header) => {
    expect(checkUploadedFile(purpose, name, 100, header).ok).toBe(false);
  });
  it("15MB 초과 거부", () => {
    expect(checkUploadRequest("quote-attachment", "a.pdf", 15 * 1024 * 1024 + 1)).not.toBeNull();
  });
  it("저장소 키에 원본 파일명·경로 문자를 쓰지 않음", () => {
    expect(buildStorageKey("quote-attachment", "guest", "1234-abcd", "../../내 로고.PNG")).toBe("quotes/guest/1234-abcd.png");
    expect(buildStorageKey("design-original", "user/../x", "id", "a.webp")).toBe("designs/userx/id.webp");
  });
});
