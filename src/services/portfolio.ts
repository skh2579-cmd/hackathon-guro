import "server-only";
import { PORTFOLIO_CATEGORIES, PORTFOLIO_ITEMS, type PortfolioItem } from "@/constants/portfolio";
import { randomUUID } from "node:crypto";
import { NotFoundError, requireAdmin, type Actor } from "@/lib/auth/actor";
import { getStorage, isStorageAvailable, type UploadTarget } from "@/lib/storage";
import { ValidationError } from "@/lib/validations/common";
import { buildStorageKey, checkUploadedFile, checkUploadRequest } from "@/lib/validations/upload-policy";
import { logActivity } from "./activity";
import { getDb, isDatabaseConfigured } from "@/lib/prisma";

export const PORTFOLIO_TAG = "portfolio";

export type PortfolioInput = {
  title: string;
  description?: string | null;
  category: string;
  imagePath: string;
  isVisible?: boolean;
  isSample?: boolean;
  displayOrder?: number;
};

/** 공개 포트폴리오 (노출 항목만, 표시 순서대로). DB 미설정 환경에서는 상수 샘플 */
export async function loadPublicPortfolio(): Promise<PortfolioItem[]> {
  if (!isDatabaseConfigured()) return [...PORTFOLIO_ITEMS];
  const rows = await getDb().portfolio.findMany({
    where: { isVisible: true },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
  });
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description ?? "",
    category: r.category as PortfolioItem["category"],
    image: r.imagePath,
    isSample: r.isSample,
  }));
}

function validate(input: PortfolioInput) {
  if (!input.title?.trim()) throw new ValidationError("제목을 입력해 주세요.");
  if (input.title.trim().length > 100) throw new ValidationError("제목은 100자 이하로 입력해 주세요.");
  if ((input.description?.length ?? 0) > 1000) throw new ValidationError("설명은 1000자 이하로 입력해 주세요.");
  if (!(PORTFOLIO_CATEGORIES as readonly string[]).includes(input.category)) throw new ValidationError("카테고리가 올바르지 않습니다.");
  if (!input.imagePath?.trim()) throw new ValidationError("이미지가 필요합니다.");
  if (input.displayOrder !== undefined && (!Number.isInteger(input.displayOrder) || Math.abs(input.displayOrder) > 100000)) throw new ValidationError("표시 순서가 올바르지 않습니다.");
}

// ---- 관리자 (spec §9.9) ----

export async function listAllPortfolio(actor: Actor) {
  requireAdmin(actor);
  return getDb().portfolio.findMany({ orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }] });
}

/** 우리 공개 버킷에 올린 이미지면 저장소 키 반환 (샘플 이미지 등 외부 경로는 null) */
export function portfolioKeyFromUrl(imagePath: string): string | null {
  const storage = getStorage("public");
  const m = decodeURIComponent(imagePath).match(/(portfolio\/[A-Za-z0-9_-]+\/[A-Za-z0-9-]+\.(?:png|jpe?g|webp))(?:$|[?&])/);
  if (!m) return null;
  return storage.publicUrl(m[1]) === imagePath ? m[1] : null;
}

/** 포트폴리오 이미지 업로드 주소 발급 (관리자, 공개 버킷) */
export async function requestPortfolioUpload(actor: Actor, input: { filename: string; size: number; contentType: string }): Promise<{ key: string; upload: UploadTarget }> {
  requireAdmin(actor);
  if (!isStorageAvailable()) throw new ValidationError("파일 저장소가 설정되지 않았습니다.");
  const error = checkUploadRequest("portfolio-image", input.filename, input.size);
  if (error) throw new ValidationError(error);
  const key = buildStorageKey("portfolio-image", "admin", randomUUID(), input.filename);
  const contentType = /^image\/(png|jpeg|webp)$/.test(input.contentType) ? input.contentType : "application/octet-stream";
  return { key, upload: await getStorage("public").createUploadTarget(key, contentType) };
}

/** 업로드 확인 — 실제 바이트로 이미지 검증 후 공개 URL 반환. 실패하면 파일 삭제 */
export async function confirmPortfolioUpload(actor: Actor, input: { key: string; filename: string }) {
  requireAdmin(actor);
  if (!input.key.startsWith("portfolio/admin/")) throw new ValidationError("잘못된 업로드 요청입니다.");
  const storage = getStorage("public");
  const [size, header] = await Promise.all([storage.size(input.key), storage.readHeader(input.key, 16)]);
  if (size === null || header === null) throw new ValidationError("업로드된 파일을 찾을 수 없습니다.");
  const check = checkUploadedFile("portfolio-image", input.filename, size, header);
  if (!check.ok) {
    await storage.delete([input.key]).catch(() => {});
    throw new ValidationError(check.error);
  }
  return { url: storage.publicUrl(input.key) };
}

export async function createPortfolio(actor: Actor, input: PortfolioInput) {
  requireAdmin(actor);
  validate(input);
  return getDb().$transaction(async (tx) => {
    const item = await tx.portfolio.create({ data: { ...input, title: input.title.trim(), description: input.description?.trim() || null } });
    await logActivity(tx, actor, { action: "portfolio.create", targetType: "portfolio", targetId: item.id, summary: `포트폴리오 등록: ${item.title}` });
    return item;
  });
}

export async function updatePortfolio(actor: Actor, id: string, input: Partial<PortfolioInput>) {
  requireAdmin(actor);
  const current = await getDb().portfolio.findUnique({ where: { id } });
  if (!current) throw new NotFoundError();
  validate({ ...current, ...input, description: input.description ?? current.description });
  const updated = await getDb().$transaction(async (tx) => {
    const item = await tx.portfolio.update({
      where: { id },
      data: { ...input, title: input.title?.trim(), description: input.description === undefined ? undefined : input.description?.trim() || null },
    });
    await logActivity(tx, actor, { action: "portfolio.update", targetType: "portfolio", targetId: id, summary: `포트폴리오 수정: ${item.title}` });
    return item;
  });
  // 이미지를 교체했으면 이전 파일 삭제
  if (input.imagePath && input.imagePath !== current.imagePath) {
    const oldKey = portfolioKeyFromUrl(current.imagePath);
    if (oldKey) await getStorage("public").delete([oldKey]).catch((e) => console.error("[portfolio] 이전 이미지 삭제 실패", e));
  }
  return updated;
}

export async function deletePortfolio(actor: Actor, id: string) {
  requireAdmin(actor);
  const current = await getDb().portfolio.findUnique({ where: { id } });
  if (!current) throw new NotFoundError();
  await getDb().$transaction(async (tx) => {
    await tx.portfolio.delete({ where: { id } });
    await logActivity(tx, actor, { action: "portfolio.delete", targetType: "portfolio", targetId: id, summary: `포트폴리오 삭제: ${current.title}` });
  });
  const key = portfolioKeyFromUrl(current.imagePath);
  if (key) await getStorage("public").delete([key]).catch((e) => console.error("[portfolio] 이미지 삭제 실패", e));
}
