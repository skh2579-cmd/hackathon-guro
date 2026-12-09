import "server-only";
import { PORTFOLIO_CATEGORIES, PORTFOLIO_ITEMS, type PortfolioItem } from "@/constants/portfolio";
import { requireAdmin, type Actor } from "@/lib/auth/actor";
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
  if (!input.title.trim()) throw new Error("제목을 입력해 주세요.");
  if (!(PORTFOLIO_CATEGORIES as readonly string[]).includes(input.category)) throw new Error("카테고리가 올바르지 않습니다.");
  if (!input.imagePath.trim()) throw new Error("이미지가 필요합니다.");
}

// ---- 관리자 (spec §9.9) ----

export async function listAllPortfolio(actor: Actor) {
  requireAdmin(actor);
  return getDb().portfolio.findMany({ orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }] });
}

export async function createPortfolio(actor: Actor, input: PortfolioInput) {
  requireAdmin(actor);
  validate(input);
  return getDb().portfolio.create({ data: { ...input, title: input.title.trim() } });
}

export async function updatePortfolio(actor: Actor, id: string, input: Partial<PortfolioInput>) {
  requireAdmin(actor);
  const current = await getDb().portfolio.findUniqueOrThrow({ where: { id } });
  validate({ ...current, ...input, description: input.description ?? current.description });
  return getDb().portfolio.update({ where: { id }, data: input });
}

export async function deletePortfolio(actor: Actor, id: string) {
  requireAdmin(actor);
  await getDb().portfolio.delete({ where: { id } });
}
