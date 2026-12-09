// 이미지 업로드 검증 (spec §6.5, §11.4). 서버 업로드가 붙으면 서버에서도 같은 규칙으로 다시 검증해야 한다.

import { ALLOWED_IMAGE_TYPES, UPLOAD_LIMITS, type AllowedMimeType } from "@/constants/design-studio";

export type UploadCheck = { ok: true; mimeType: AllowedMimeType; extension: string } | { ok: false; error: string };

/** 파일 앞부분 바이트(매직 넘버)로 실제 형식 판별 */
export function detectImageType(bytes: Uint8Array): AllowedMimeType | null {
  const b = bytes;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) {
    return "image/png";
  }
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    b.length >= 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && // RIFF
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 // WEBP
  ) {
    return "image/webp";
  }
  return null;
}

export function getExtension(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : "";
}

/** 파일명·크기·선언된 MIME·실제 바이트를 교차 검증 */
export function checkImageFile(input: { name: string; size: number; type: string; header: Uint8Array }): UploadCheck {
  const extension = getExtension(input.name);
  const allowedExtensions = Object.values(ALLOWED_IMAGE_TYPES).flat() as string[];
  if (!allowedExtensions.includes(extension)) {
    return { ok: false, error: "PNG, JPG, JPEG, WebP 파일만 업로드할 수 있습니다." };
  }
  if (input.size <= 0) {
    return { ok: false, error: "빈 파일은 업로드할 수 없습니다." };
  }
  if (input.size > UPLOAD_LIMITS.maxBytes) {
    return { ok: false, error: `파일 크기는 ${UPLOAD_LIMITS.maxBytes / 1024 / 1024}MB 이하만 가능합니다.` };
  }
  const detected = detectImageType(input.header);
  if (!detected) {
    return { ok: false, error: "이미지 파일 형식이 올바르지 않습니다." };
  }
  if (!(ALLOWED_IMAGE_TYPES[detected] as readonly string[]).includes(extension)) {
    return { ok: false, error: "파일 확장자와 실제 파일 형식이 일치하지 않습니다." };
  }
  if (input.type && input.type !== detected) {
    return { ok: false, error: "파일 형식 정보가 실제 파일과 일치하지 않습니다." };
  }
  return { ok: true, mimeType: detected, extension };
}

export function checkImageDimensions(width: number, height: number): string | null {
  const { minDimension, maxDimension } = UPLOAD_LIMITS;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return "이미지를 읽을 수 없습니다.";
  }
  if (width < minDimension || height < minDimension) {
    return `이미지는 가로·세로 ${minDimension}px 이상이어야 합니다.`;
  }
  if (width > maxDimension || height > maxDimension) {
    return `이미지는 가로·세로 ${maxDimension}px 이하만 가능합니다.`;
  }
  return null;
}

/** 저장용 안전한 파일명: 원본 이름을 쓰지 않고 랜덤 ID + 검증된 확장자 */
export function createSafeFilename(id: string, mimeType: AllowedMimeType): string {
  const ext = ALLOWED_IMAGE_TYPES[mimeType][0];
  const safeId = id.replace(/[^a-zA-Z0-9-]/g, "");
  return `${safeId}.${ext}`;
}

/** 화면 표시용 원본 파일명 정리 (경로·제어문자 제거, 길이 제한) */
export function sanitizeDisplayName(filename: string, maxLength = 80): string {
  const base = (filename.split(/[\\/]/).pop() ?? "")
    .replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "")
    .trim();
  const name = base.length > 0 ? base : "image";
  return name.length > maxLength ? name.slice(0, maxLength) : name;
}
