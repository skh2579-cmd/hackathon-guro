import "server-only";
import { ORDER_STATUS_LABELS } from "@/constants/statuses";
import type { Prisma } from "@/generated/prisma/client";
import { pageArgs, paged } from "@/lib/utils/pagination";
import { logActivity } from "./activity";
import type { OrderStatus } from "@/generated/prisma/enums";
import { isAdmin, NotFoundError, requireAdmin, requireUser, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { optionalAmount, optionalText, requireOneOf, ValidationError } from "@/lib/validations/common";
import { nextNumber } from "./sequences";

const ORDER_STATUSES: OrderStatus[] = ["quote_received", "consulting", "quote_sent", "confirmed", "waiting", "printing", "inspected", "shipped", "cancelled"];

/**
 * 승인된 견적을 주문으로 전환 (관리자 전용).
 * 견적 승인만으로 주문이 자동 확정되지 않는다 (spec §7.5) — 관리자가 이 함수를 명시적으로 호출해야 한다.
 */
export async function convertQuoteToOrder(
  actor: Actor,
  quoteId: string,
  input: { totalAmount?: number; dueDate?: Date | null; shirtColor?: string | null; memo?: string | null } = {},
) {
  const admin = requireAdmin(actor);
  return getDb().$transaction(async (tx) => {
    const quote = await tx.quoteRequest.findUnique({ where: { id: quoteId } });
    if (!quote) throw new NotFoundError();
    if (quote.status !== "approved") throw new ValidationError("승인된 견적만 주문으로 전환할 수 있습니다.");
    const totalAmount = optionalAmount(input.totalAmount ?? quote.quotedAmount, "주문 금액");
    if (totalAmount === null) throw new ValidationError("주문 금액을 입력해 주세요.");

    const now = new Date();
    const order = await tx.order.create({
      data: {
        orderNumber: await nextNumber(tx, "order"),
        customerId: quote.customerId,
        quoteId: quote.id,
        orderStatus: "confirmed",
        totalQuantity: quote.quantity,
        totalAmount,
        dueDate: input.dueDate ?? quote.desiredDueDate,
        confirmedAt: now,
        items: {
          create: {
            clothingType: quote.clothingType,
            shirtColor: input.shirtColor ?? null,
            printingMethod: quote.printingMethod,
            quantity: quote.quantity,
            printSide: quote.printSide,
            designId: quote.designId,
            unitPrice: Math.round(totalAmount / quote.quantity),
            subtotal: totalAmount,
          },
        },
        statusLogs: {
          create: { previousStatus: null, newStatus: "confirmed", changedById: admin.userId, memo: optionalText(input.memo, 1000) ?? "견적에서 주문 전환" },
        },
      },
    });
    await tx.quoteRequest.update({ where: { id: quote.id }, data: { status: "converted" } });
    await logActivity(tx, actor, { action: "quote.convert", targetType: "order", targetId: order.id, summary: `${quote.quoteNumber} → 주문 ${order.orderNumber} 전환 (${totalAmount.toLocaleString()}원)` });
    return order;
  });
}

/** 본인 주문 목록 (spec §8.3) — 고객 레코드가 본인 계정에 연결된 주문만 */
export async function listMyOrders(actor: Actor) {
  const user = requireUser(actor);
  return getDb().order.findMany({
    where: { customer: { userId: user.userId } },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });
}

/** 주문 상세 — 본인 또는 관리자. 다른 고객 주문은 존재 여부도 알리지 않음 (spec §8.3) */
export async function getOrder(actor: Actor, id: string) {
  const user = requireUser(actor);
  const order = await getDb().order.findFirst({
    where: { id, ...(isAdmin(actor) ? {} : { customer: { userId: user.userId } }) },
    include: {
      items: { include: { design: { select: { id: true, designNumber: true, frontPreviewPath: true, backPreviewPath: true } } } },
      statusLogs: isAdmin(actor) ? { orderBy: { createdAt: "asc" } } : false,
    },
  });
  if (!order) throw new NotFoundError();
  return order;
}

// ---- 관리자 (spec §9.5, §9.6) ----

export async function listAllOrders(actor: Actor, opts: { status?: OrderStatus; search?: string; page?: number } = {}) {
  requireAdmin(actor);
  const page = opts.page ?? 1;
  const q = opts.search?.trim();
  const where: Prisma.OrderWhereInput = {
    ...(opts.status ? { orderStatus: opts.status } : {}),
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" } },
            { customer: { contactName: { contains: q, mode: "insensitive" } } },
            { customer: { companyName: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    getDb().order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...pageArgs(page),
      include: { customer: { select: { companyName: true, contactName: true } }, items: { select: { clothingType: true, printSide: true } } },
    }),
    getDb().order.count({ where }),
  ]);
  return paged(items, total, page);
}

/** 주문 상세 (관리자) — 고객, 견적, 작업 항목, 상태 변경 이력 */
export async function getOrderForAdmin(actor: Actor, id: string) {
  requireAdmin(actor);
  const order = await getDb().order.findUnique({
    where: { id },
    include: {
      customer: true,
      quote: { select: { id: true, quoteNumber: true } },
      items: { include: { design: { select: { id: true, designNumber: true, frontPreviewPath: true } } } },
      statusLogs: { orderBy: { createdAt: "desc" }, include: { changedBy: { select: { name: true, email: true } } } },
    },
  });
  if (!order) throw new NotFoundError();
  return order;
}

/** 주문 상태 변경 + 이력 기록 (변경 전/후, 변경 관리자, 시간, 메모 — spec §9.6) */
export async function updateOrderStatus(actor: Actor, id: string, newStatus: OrderStatus, memo?: string | null) {
  const admin = requireAdmin(actor);
  const status = requireOneOf(newStatus, ORDER_STATUSES, "주문 상태");
  return getDb().$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id } });
    if (!current) throw new NotFoundError();
    if (current.orderStatus === status) return current;
    const updated = await tx.order.update({
      where: { id },
      data: {
        orderStatus: status,
        completedAt: status === "shipped" ? new Date() : current.completedAt,
        statusLogs: {
          create: { previousStatus: current.orderStatus, newStatus: status, changedById: admin.userId, memo: optionalText(memo, 1000) },
        },
      },
    });
    await logActivity(tx, actor, { action: "order.status", targetType: "order", targetId: id, summary: `${current.orderNumber}: 상태 ${ORDER_STATUS_LABELS[current.orderStatus]} → ${ORDER_STATUS_LABELS[status]}` });
    return updated;
  });
}

/** 납기일·관리자 메모 수정 */
export async function updateOrder(actor: Actor, id: string, input: { dueDate?: Date | null; adminMemo?: string | null }) {
  requireAdmin(actor);
  return getDb().$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id } });
    if (!current) throw new NotFoundError();
    const updated = await tx.order.update({
      where: { id },
      data: {
        dueDate: input.dueDate === undefined ? undefined : input.dueDate,
        adminMemo: input.adminMemo === undefined ? undefined : optionalText(input.adminMemo, 5000),
      },
    });
    await logActivity(tx, actor, { action: "order.update", targetType: "order", targetId: id, summary: `${current.orderNumber}: 납기·메모 수정` });
    return updated;
  });
}
