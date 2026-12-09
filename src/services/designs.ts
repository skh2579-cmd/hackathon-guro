import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { CANVAS_VERSION } from "@/constants/design-studio";
import { NotFoundError, ownerFilter, requireAdmin, requireUser, type Actor } from "@/lib/auth/actor";
import { parseDesignData } from "@/lib/design-studio/serialize";
import { getDb } from "@/lib/prisma";
import { ValidationError } from "@/lib/validations/common";
import type { DesignData, SideDesign } from "@/types/design";
import { nextNumber } from "./sequences";

export type DesignInput = Omit<DesignData, "design_id" | "canvas_version"> & {
  frontPreviewPath?: string | null;
  backPreviewPath?: string | null;
};

/** 저장 전 디자인 JSON 검증 (PHASE 3 parseDesignData 재사용) */
function validateDesign(input: DesignInput): DesignData {
  const parsed = parseDesignData({ ...input, design_id: "pending", canvas_version: CANVAS_VERSION });
  if (!parsed) throw new ValidationError("디자인 데이터가 올바르지 않습니다.");
  return parsed;
}

const toJson = (side: SideDesign) => side as unknown as Prisma.InputJsonValue;

/** 디자인 저장 (회원 전용). designId 가 있으면 본인 디자인만 수정 */
export async function saveDesign(actor: Actor, input: DesignInput, designId?: string) {
  const user = requireUser(actor);
  const design = validateDesign(input);
  const data = {
    shirtType: design.shirt_type,
    shirtColor: design.shirt_color,
    canvasVersion: design.canvas_version,
    frontDesignJson: toJson(design.front),
    backDesignJson: toJson(design.back),
    frontPreviewPath: input.frontPreviewPath ?? null,
    backPreviewPath: input.backPreviewPath ?? null,
  };

  return getDb().$transaction(async (tx) => {
    if (designId) {
      const own = await tx.design.findFirst({ where: { id: designId, userId: user.userId } });
      if (!own) throw new NotFoundError();
      if (own.status === "approved") throw new ValidationError("최종 승인된 디자인은 수정할 수 없습니다.");
      return tx.design.update({ where: { id: own.id }, data });
    }
    const customer = await tx.customer.findUnique({ where: { userId: user.userId }, select: { id: true } });
    return tx.design.create({
      data: { ...data, designNumber: await nextNumber(tx, "design"), userId: user.userId, customerId: customer?.id ?? null },
    });
  });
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
  await getDb().design.delete({ where: { id: own.id } });
}

// ---- 관리자 (spec §9.8) ----

export async function listAllDesigns(actor: Actor) {
  requireAdmin(actor);
  return getDb().design.findMany({ orderBy: { updatedAt: "desc" }, include: { user: { select: { name: true, email: true } } } });
}

/** 최종 승인 디자인 지정 */
export async function approveDesign(actor: Actor, id: string) {
  requireAdmin(actor);
  return getDb().design.update({ where: { id }, data: { status: "approved" } });
}
