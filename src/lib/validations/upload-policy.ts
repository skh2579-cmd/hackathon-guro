// 업로드 용도별 정책 (spec §6.5, §7.2, §11.4). 서버(confirmUpload)에서 실제 파일 앞부분 바이트로 다시 검증한다.
import { UPLOAD_LIMITS } from "@/constants/design-studio";
import { detectImageType, getExtension } from "./image-upload";

export type UploadPurpose = "design-original" | "design-preview" | "quote-attachment" | "portfolio-image";

export type DetectedType = "image/png" | "image/jpeg" | "image/webp" | "application/pdf" | "image/vnd.adobe.photoshop" | "application/postscript";

type Policy = {
  /** 허용 형식 → 허용 확장자 */
  types: Partial<Record<DetectedType, readonly string[]>>;
  maxBytes: number;
  /** 비회원 업로드 허용 여부 */
  allowGuest: boolean;
  /** 관리자 전용 */
  adminOnly?: boolean;
  /** 저장 버킷 — public 은 누구나 볼 수 있는 고정 URL (포트폴리오) */
  bucket: "private" | "public";
};

const IMAGE_TYPES = { "image/png": ["png"], "image/jpeg": ["jpg", "jpeg"], "image/webp": ["webp"] } as const;

export const UPLOAD_POLICIES: Record<UploadPurpose, Policy> = {
  "design-original": { types: IMAGE_TYPES, maxBytes: UPLOAD_LIMITS.maxBytes, allowGuest: false, bucket: "private" },
  "design-preview": { types: { "image/png": ["png"] }, maxBytes: 5 * 1024 * 1024, allowGuest: false, bucket: "private" },
  // 견적 첨부: 이미지 + PDF + PSD + AI(Illustrator — PDF 또는 PostScript 기반)
  "quote-attachment": {
    types: { ...IMAGE_TYPES, "application/pdf": ["pdf", "ai"], "image/vnd.adobe.photoshop": ["psd"], "application/postscript": ["ai", "eps"] },
    maxBytes: UPLOAD_LIMITS.maxBytes,
    allowGuest: true,
    bucket: "private",
  },
  // 포트폴리오 이미지 (spec §9.9) — 관리자 전용, 공개 버킷
  "portfolio-image": { types: IMAGE_TYPES, maxBytes: UPLOAD_LIMITS.maxBytes, allowGuest: false, adminOnly: true, bucket: "public" },
};

export const MAX_QUOTE_ATTACHMENTS = 5;

/** 파일 앞부분 바이트로 형식 판별 (이미지 + 디자인 문서) */
export function detectFileType(bytes: Uint8Array): DetectedType | null {
  const image = detectImageType(bytes);
  if (image) return image;
  const ascii = (n: number) => String.fromCharCode(...bytes.slice(0, n));
  if (bytes.length >= 5 && ascii(5) === "%PDF-") return "application/pdf";
  if (bytes.length >= 4 && ascii(4) === "8BPS") return "image/vnd.adobe.photoshop";
  if (bytes.length >= 4 && ascii(4) === "%!PS") return "application/postscript";
  return null;
}

export function allowedExtensions(purpose: UploadPurpose): string[] {
  return [...new Set(Object.values(UPLOAD_POLICIES[purpose].types).flat())] as string[];
}

export function acceptAttribute(purpose: UploadPurpose): string {
  return allowedExtensions(purpose).map((e) => `.${e}`).join(",");
}

/** 업로드 요청 단계 검증 (파일명·크기). 실제 형식은 confirm 단계에서 바이트로 확인 */
export function checkUploadRequest(purpose: UploadPurpose, filename: string, size: number): string | null {
  const policy = UPLOAD_POLICIES[purpose];
  const ext = getExtension(filename);
  if (!allowedExtensions(purpose).includes(ext)) return `허용되지 않은 파일 형식입니다. (${allowedExtensions(purpose).join(", ").toUpperCase()})`;
  if (!Number.isFinite(size) || size <= 0) return "빈 파일은 업로드할 수 없습니다.";
  if (size > policy.maxBytes) return `파일 크기는 ${Math.round(policy.maxBytes / 1024 / 1024)}MB 이하만 가능합니다.`;
  return null;
}

/** 업로드 완료 후 검증: 실제 바이트 형식 ↔ 확장자 ↔ 정책 */
export function checkUploadedFile(purpose: UploadPurpose, filename: string, size: number, header: Uint8Array): { ok: true; mimeType: DetectedType } | { ok: false; error: string } {
  const requestError = checkUploadRequest(purpose, filename, size);
  if (requestError) return { ok: false, error: requestError };
  const detected = detectFileType(header);
  const allowed = detected ? UPLOAD_POLICIES[purpose].types[detected] : undefined;
  if (!detected || !allowed) return { ok: false, error: "파일 형식이 올바르지 않습니다." };
  if (!allowed.includes(getExtension(filename))) return { ok: false, error: "파일 확장자와 실제 파일 형식이 일치하지 않습니다." };
  return { ok: true, mimeType: detected };
}

/** 저장소 키: <용도>/<소유자>/<uuid>.<확장자> — 원본 파일명은 키에 쓰지 않는다 */
export function buildStorageKey(purpose: UploadPurpose, owner: string, id: string, filename: string): string {
  const ext = getExtension(filename);
  const folder = purpose === "quote-attachment" ? "quotes" : purpose === "portfolio-image" ? "portfolio" : "designs";
  const safeOwner = owner.replace(/[^A-Za-z0-9_-]/g, "");
  return `${folder}/${safeOwner}/${id.replace(/[^A-Za-z0-9-]/g, "")}.${ext}`;
}
