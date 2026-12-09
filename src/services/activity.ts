import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdmin, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";

/** 관리자 작업 이력 기록 (spec §2.2). 트랜잭션 안에서 호출하면 작업과 함께 커밋된다 */
export async function logActivity(
  db: Pick<Prisma.TransactionClient, "adminActivityLog">,
  actor: Actor,
  entry: { action: string; targetType: string; targetId?: string | null; summary: string; detail?: Prisma.InputJsonValue },
) {
  await db.adminActivityLog.create({
    data: {
      actorId: actor?.userId ?? null,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId ?? null,
      summary: entry.summary.slice(0, 500),
      detail: entry.detail,
    },
  });
}

export async function listActivity(actor: Actor, filter: { targetType?: string; targetId?: string; take?: number } = {}) {
  requireAdmin(actor);
  return getDb().adminActivityLog.findMany({
    where: { targetType: filter.targetType, targetId: filter.targetId },
    orderBy: { createdAt: "desc" },
    take: filter.take ?? 50,
    include: { actor: { select: { name: true, email: true } } },
  });
}
