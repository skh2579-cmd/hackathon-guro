import "server-only";
import { randomUUID } from "node:crypto";
import type { AssetType } from "@/generated/prisma/enums";
import { isAdmin, NotFoundError, requireAdmin, requireUser, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { getStorage, isStorageAvailable, type UploadTarget } from "@/lib/storage";
import { sanitizeDisplayName } from "@/lib/validations/image-upload";
import { ValidationError } from "@/lib/validations/common";
import { buildStorageKey, checkUploadedFile, checkUploadRequest, UPLOAD_POLICIES, type UploadPurpose } from "@/lib/validations/upload-policy";

const ASSET_TYPE_BY_PURPOSE: Record<UploadPurpose, AssetType[]> = {
  "design-original": ["original"],
  "design-preview": ["front_preview", "back_preview"],
  "quote-attachment": ["attachment"],
  "portfolio-image": [], // 포트폴리오는 services/portfolio.ts (관리자 전용, 공개 버킷)
};

/** 비회원 첨부는 업로드 후 이 시간 안에 견적에 연결해야 한다 */
const GUEST_ATTACH_WINDOW_MS = 6 * 60 * 60 * 1000;

const ownerSegment = (actor: Actor) => actor?.userId.replace(/[^A-Za-z0-9_-]/g, "") ?? "guest";

function assertStorage() {
  if (!isStorageAvailable()) throw new ValidationError("현재 파일 업로드를 사용할 수 없습니다. 파일은 이메일 또는 카카오톡으로 보내주세요.");
}

/** 1) 업로드 주소 발급 — 브라우저가 이 주소로 파일을 직접 올린다 */
export async function requestUpload(
  actor: Actor,
  input: { purpose: UploadPurpose; filename: string; size: number; contentType: string },
): Promise<{ key: string; upload: UploadTarget }> {
  assertStorage();
  const policy = UPLOAD_POLICIES[input.purpose];
  if (!policy || policy.bucket !== "private") throw new ValidationError("잘못된 업로드 요청입니다.");
  if (!policy.allowGuest) requireUser(actor);
  const error = checkUploadRequest(input.purpose, input.filename, input.size);
  if (error) throw new ValidationError(error);
  const key = buildStorageKey(input.purpose, ownerSegment(actor), randomUUID(), input.filename);
  const contentType = /^[\w.+-]+\/[\w.+-]+$/.test(input.contentType) ? input.contentType : "application/octet-stream";
  return { key, upload: await getStorage().createUploadTarget(key, contentType) };
}

/** 2) 업로드 완료 확인 — 실제 바이트로 형식 검증 후 DB 기록. 실패하면 파일 삭제 */
export async function confirmUpload(
  actor: Actor,
  input: { purpose: UploadPurpose; key: string; filename: string; assetType?: AssetType },
) {
  assertStorage();
  const policy = UPLOAD_POLICIES[input.purpose];
  if (!policy || policy.bucket !== "private") throw new ValidationError("잘못된 업로드 요청입니다.");
  if (!policy.allowGuest) requireUser(actor);
  const folder = input.purpose === "quote-attachment" ? "quotes" : "designs";
  if (!input.key.startsWith(`${folder}/${ownerSegment(actor)}/`)) throw new ValidationError("잘못된 업로드 요청입니다.");
  const assetType = input.assetType ?? ASSET_TYPE_BY_PURPOSE[input.purpose][0];
  if (!ASSET_TYPE_BY_PURPOSE[input.purpose].includes(assetType)) throw new ValidationError("잘못된 업로드 요청입니다.");

  const storage = getStorage();
  const [size, header] = await Promise.all([storage.size(input.key), storage.readHeader(input.key, 16)]);
  if (size === null || header === null) throw new ValidationError("업로드된 파일을 찾을 수 없습니다.");
  const check = checkUploadedFile(input.purpose, input.filename, size, header);
  if (!check.ok) {
    await storage.delete([input.key]).catch(() => {});
    throw new ValidationError(check.error);
  }
  const existing = await getDb().designAsset.findUnique({ where: { filePath: input.key } });
  if (existing) throw new ValidationError("이미 등록된 파일입니다.");
  return getDb().designAsset.create({
    data: {
      userId: actor?.userId ?? null,
      filePath: input.key,
      originalFilename: sanitizeDisplayName(input.filename, 200),
      mimeType: check.mimeType,
      fileSize: size,
      assetType,
    },
    select: { id: true, filePath: true, originalFilename: true, mimeType: true, fileSize: true, assetType: true },
  });
}

/**
 * 견적 첨부로 연결 가능한 파일인지 확인하고 id 목록 반환 (createQuote 트랜잭션에서 사용).
 * 회원: 본인 파일, 비회원: 소유자 없는 최근 업로드 파일. 이미 연결된 파일은 불가.
 */
export async function claimableAttachmentIds(
  tx: Pick<ReturnType<typeof getDb>, "designAsset">,
  actor: Actor,
  ids: string[],
): Promise<string[]> {
  if (ids.length === 0) return [];
  const unique = [...new Set(ids)];
  const rows = await tx.designAsset.findMany({
    where: {
      id: { in: unique },
      assetType: "attachment",
      quoteId: null,
      designId: null,
      userId: actor?.userId ?? null,
      ...(actor ? {} : { createdAt: { gte: new Date(Date.now() - GUEST_ATTACH_WINDOW_MS) } }),
    },
    select: { id: true },
  });
  if (rows.length !== unique.length) throw new ValidationError("첨부 파일을 확인할 수 없습니다. 다시 업로드해 주세요.");
  return rows.map((r) => r.id);
}

/** 파일 다운로드용 서명 URL — 소유자 또는 관리자 */
export async function getAssetUrl(actor: Actor, assetId: string, expiresInSeconds = 600) {
  const user = requireUser(actor);
  const asset = await getDb().designAsset.findFirst({
    where: { id: assetId, ...(isAdmin(actor) ? {} : { userId: user.userId }) },
    select: { filePath: true, originalFilename: true, mimeType: true },
  });
  if (!asset) throw new NotFoundError();
  return { ...asset, url: await getStorage().createSignedUrl(asset.filePath, expiresInSeconds) };
}

/** 디자인에 연결된 파일들의 서명 URL (편집기에서 다른 기기로 불러올 때) */
export async function getDesignAssetUrls(actor: Actor, designId: string) {
  const user = requireUser(actor);
  const design = await getDb().design.findFirst({
    where: { id: designId, ...(isAdmin(actor) ? {} : { userId: user.userId }) },
    select: { assets: { select: { id: true, filePath: true, assetType: true, originalFilename: true } } },
  });
  if (!design) throw new NotFoundError();
  const storage = getStorage();
  return Promise.all(design.assets.map(async (a) => ({ ...a, url: await storage.createSignedUrl(a.filePath, 600) })));
}

/** 연결 안 된 파일로 보는 기준 — 업로드 후 이 시간이 지나도 견적·디자인에 연결되지 않은 파일 */
export const ORPHAN_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * 연결 안 된 업로드 파일 정리 (관리자). 
 * ① DB 기록은 있으나 견적·디자인에 연결되지 않은 지 24시간 지난 파일
 * ② 저장소에만 있고 DB 기록이 없는 지 24시간 지난 파일 (업로드 후 확인 단계 실패 등)
 */
export async function cleanupOrphanAssets(actor: Actor, now = new Date()) {
  requireAdmin(actor);
  const cutoff = new Date(now.getTime() - ORPHAN_AGE_MS);
  const storage = getStorage("private");
  const stale = await getDb().designAsset.findMany({
    where: { designId: null, quoteId: null, createdAt: { lt: cutoff } },
    select: { id: true, filePath: true },
  });
  if (stale.length) {
    await storage.delete(stale.map((a) => a.filePath));
    await getDb().designAsset.deleteMany({ where: { id: { in: stale.map((a) => a.id) } } });
  }
  const known = new Set((await getDb().designAsset.findMany({ select: { filePath: true } })).map((a) => a.filePath));
  const files = await storage.listAll();
  const untracked = files.filter((f) => /^(designs|quotes)\//.test(f.key) && !known.has(f.key) && (!f.createdAt || f.createdAt < cutoff)).map((f) => f.key);
  if (untracked.length) await storage.delete(untracked);
  return { unlinked: stale.length, untracked: untracked.length };
}
