import "server-only";
import { pageArgs, paged } from "@/lib/utils/pagination";
import { logActivity } from "./activity";
import type { Prisma } from "@/generated/prisma/client";
import { CANVAS_VERSION } from "@/constants/design-studio";
import { NotFoundError, ownerFilter, requireAdmin, requireUser, type Actor } from "@/lib/auth/actor";
import { parseDesignData } from "@/lib/design-studio/serialize";
import { getDb } from "@/lib/prisma";
import { getStorage } from "@/lib/storage";
import { ValidationError } from "@/lib/validations/common";
import type { DesignData, SideDesign } from "@/types/design";
import { nextNumber } from "./sequences";

export type DesignInput = Omit<DesignData, "design_id" | "canvas_version"> & {
  /** 업로드·확인된 미리보기 파일 (design_assets id) */
  frontPreviewAssetId?: string | null;
  backPreviewAssetId?: string | null;
};

/** 저장 전 디자인 JSON 검증 (PHASE 3 parseDesignData 재사용) */
function validateDesign(input: DesignInput): DesignData {
  const parsed = parseDesignData({ ...input, design_id: "pending", canvas_version: CANVAS_VERSION });
  if (!parsed) throw new ValidationError("디자인 데이터가 올바르지 않습니다.");
  return parsed;
}

const toJson = (side: SideDesign) => side as unknown as Prisma.InputJsonValue;

/**
 * 디자인 저장 (회원 전용). designId 가 있으면 본인 디자인만 수정.
 * 이미지의 asset_id 는 업로드·확인된 design_assets id 여야 하며(본인 파일), 저장 후 디자인에 연결된다.
 * 더 이상 쓰지 않는 파일(이전 미리보기·삭제된 이미지)은 DB 와 저장소에서 정리한다.
 */
export async function saveDesign(actor: Actor, input: DesignInput, designId?: string) {
  const user = requireUser(actor);
  const design = validateDesign(input);
  const imageAssetIds = [...new Set([...design.front.images, ...design.back.images].map((i) => i.asset_id))];
  const previewIds = [input.frontPreviewAssetId, input.backPreviewAssetId].filter((v): v is string => !!v);

  const { saved, removedKeys } = await getDb().$transaction(async (tx) => {
    let own: { id: string; status: string } | null = null;
    if (designId) {
      own = await tx.design.findFirst({ where: { id: designId, userId: user.userId }, select: { id: true, status: true } });
      if (!own) throw new NotFoundError();
      if (own.status === "approved") throw new ValidationError("최종 승인된 디자인은 수정할 수 없습니다.");
    }

    // 본인 파일이고, 아직 연결되지 않았거나 이 디자인에 연결된 파일만 사용 가능
    const wanted = [...imageAssetIds, ...previewIds];
    const assets = await tx.designAsset.findMany({
      where: { id: { in: wanted }, userId: user.userId, quoteId: null, OR: [{ designId: null }, ...(own ? [{ designId: own.id }] : [])] },
      select: { id: true, filePath: true, assetType: true },
    });
    const byId = new Map(assets.map((a) => [a.id, a]));
    for (const id of imageAssetIds) if (byId.get(id)?.assetType !== "original") throw new ValidationError("디자인 이미지 파일을 확인할 수 없습니다.");
    if (input.frontPreviewAssetId && byId.get(input.frontPreviewAssetId)?.assetType !== "front_preview") throw new ValidationError("미리보기 파일을 확인할 수 없습니다.");
    if (input.backPreviewAssetId && byId.get(input.backPreviewAssetId)?.assetType !== "back_preview") throw new ValidationError("미리보기 파일을 확인할 수 없습니다.");

    // JSON 의 image_url 은 저장소 키로 고정 (클라이언트 값 신뢰 안 함)
    const withKeys = (side: SideDesign): SideDesign => ({ images: side.images.map((img) => ({ ...img, image_url: byId.get(img.asset_id)!.filePath })) });
    const data = {
      shirtType: design.shirt_type,
      shirtColor: design.shirt_color,
      canvasVersion: design.canvas_version,
      frontDesignJson: toJson(withKeys(design.front)),
      backDesignJson: toJson(withKeys(design.back)),
      frontPreviewPath: input.frontPreviewAssetId ? byId.get(input.frontPreviewAssetId)!.filePath : null,
      backPreviewPath: input.backPreviewAssetId ? byId.get(input.backPreviewAssetId)!.filePath : null,
    };

    const saved = own
      ? await tx.design.update({ where: { id: own.id }, data })
      : await tx.design.create({
          data: {
            ...data,
            designNumber: await nextNumber(tx, "design"),
            userId: user.userId,
            customerId: (await tx.customer.findUnique({ where: { userId: user.userId }, select: { id: true } }))?.id ?? null,
          },
        });

    await tx.designAsset.updateMany({ where: { id: { in: wanted } }, data: { designId: saved.id } });
    const stale = await tx.designAsset.findMany({ where: { designId: saved.id, id: { notIn: wanted } }, select: { id: true, filePath: true } });
    if (stale.length) await tx.designAsset.deleteMany({ where: { id: { in: stale.map((a) => a.id) } } });
    return { saved, removedKeys: stale.map((a) => a.filePath) };
  });

  if (removedKeys.length) await getStorage().delete(removedKeys).catch((e) => console.error("[designs] 파일 정리 실패", e));
  return saved;
}

/** 본인 디자인 목록 (spec §8.2 디자인 저장 내역) */
export async function listMyDesigns(actor: Actor) {
  const user = requireUser(actor);
  return getDb().design.findMany({ where: { userId: user.userId }, orderBy: { updatedAt: "desc" } });
}

/** 디자인 상세 — 본인 또는 관리자 */
export async function getDesign(actor: Actor, id: string) {
  const design = await getDb().design.findFirst({ where: { id, ...ownerFilter(actor) }, include: { assets: true } });
  if (!design) throw new NotFoundError();
  return design;
}

export async function deleteDesign(actor: Actor, id: string) {
  const user = requireUser(actor);
  const own = await getDb().design.findFirst({ where: { id, userId: user.userId }, include: { _count: { select: { quoteRequests: true, orderItems: true } } } });
  if (!own) throw new NotFoundError();
  if (own._count.quoteRequests > 0 || own._count.orderItems > 0) throw new ValidationError("견적이나 주문에 연결된 디자인은 삭제할 수 없습니다.");
  const assets = await getDb().designAsset.findMany({ where: { designId: own.id }, select: { filePath: true } });
  await getDb().design.delete({ where: { id: own.id } }); // design_assets 는 cascade 삭제
  if (assets.length) await getStorage().delete(assets.map((a) => a.filePath)).catch((e) => console.error("[designs] 파일 정리 실패", e));
}

// ---- 관리자 (spec §9.8) ----

export async function listAllDesigns(actor: Actor, opts: { status?: "draft" | "submitted" | "approved"; search?: string; page?: number } = {}) {
  requireAdmin(actor);
  const page = opts.page ?? 1;
  const q = opts.search?.trim();
  const where: Prisma.DesignWhereInput = {
    ...(opts.status ? { status: opts.status } : {}),
    ...(q
      ? {
          OR: [
            { designNumber: { contains: q, mode: "insensitive" } },
            { user: { name: { contains: q, mode: "insensitive" } } },
            { user: { email: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    getDb().design.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      ...pageArgs(page),
      include: { user: { select: { name: true, email: true } }, _count: { select: { quoteRequests: true, orderItems: true } } },
    }),
    getDb().design.count({ where }),
  ]);
  return paged(items, total, page);
}

/** 디자인 상세 (관리자) — 파일, 연결된 견적·주문 */
export async function getDesignForAdmin(actor: Actor, id: string) {
  requireAdmin(actor);
  const design = await getDb().design.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true } },
      customer: { select: { id: true, contactName: true, companyName: true } },
      assets: { orderBy: { createdAt: "asc" } },
      quoteRequests: { select: { id: true, quoteNumber: true, status: true } },
      orderItems: { select: { order: { select: { id: true, orderNumber: true, orderStatus: true } } } },
    },
  });
  if (!design) throw new NotFoundError();
  return design;
}

/** 최종 승인 디자인 지정 (승인 후 고객은 수정 불가) */
export async function approveDesign(actor: Actor, id: string) {
  requireAdmin(actor);
  return getDb().$transaction(async (tx) => {
    const design = await tx.design.update({ where: { id }, data: { status: "approved" } });
    await logActivity(tx, actor, { action: "design.approve", targetType: "design", targetId: id, summary: `${design.designNumber}: 최종 승인 디자인 지정` });
    return design;
  });
}
