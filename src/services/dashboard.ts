import "server-only";
import { requireAdmin, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { paymentWhere } from "./orders";

/** 한국 시간 기준 이번 달 1일 0시 (UTC Date) */
export function startOfMonthKST(now = new Date()): Date {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), 1) - 9 * 60 * 60 * 1000);
}

/**
 * 관리자 대시보드 통계 (spec §9.1) — 모두 실제 DB 값, 데이터가 없으면 0.
 * 매출·수량은 취소된 주문을 제외하고, 이번 달은 주문 확정일(confirmed_at, 한국 시간) 기준.
 */
export async function getDashboardStats(actor: Actor, now = new Date()) {
  requireAdmin(actor);
  const db = getDb();
  const monthStart = startOfMonthKST(now);
  const active = { orderStatus: { not: "cancelled" as const } };

  const [customers, quoteGroups, orderGroups, newInquiries, unpaid, overduePayments, totals, monthTotals, recentQuotes, recentInquiries] = await Promise.all([
    db.customer.count(),
    db.quoteRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    db.order.groupBy({ by: ["orderStatus"], _count: { _all: true } }),
    db.inquiry.count({ where: { status: "new" } }),
    db.order.aggregate({ where: { ...active, paymentStatus: "pending" }, _sum: { totalAmount: true }, _count: { _all: true } }),
    db.order.count({ where: paymentWhere("overdue", now) }),
    db.order.aggregate({ where: active, _sum: { totalQuantity: true, totalAmount: true }, _count: { _all: true } }),
    db.order.aggregate({ where: { ...active, confirmedAt: { gte: monthStart } }, _sum: { totalQuantity: true, totalAmount: true }, _count: { _all: true } }),
    db.quoteRequest.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { customer: { select: { companyName: true, contactName: true } } } }),
    db.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { customer: { select: { companyName: true, contactName: true } } } }),
  ]);

  const quoteCount = (s: string) => quoteGroups.find((g) => g.status === s)?._count._all ?? 0;
  const orderCount = (s: string) => orderGroups.find((g) => g.orderStatus === s)?._count._all ?? 0;

  return {
    customers,
    newQuotes: quoteCount("received"),
    consultingQuotes: quoteCount("reviewing") + quoteCount("consulting"),
    confirmedOrders: orderCount("confirmed"),
    waitingOrders: orderCount("waiting"),
    printingOrders: orderCount("printing"),
    inspectedOrders: orderCount("inspected"),
    shippedOrders: orderCount("shipped"),
    newInquiries,
    unpaid: { orders: unpaid._count._all, amount: unpaid._sum.totalAmount ?? 0 },
    overduePayments,
    total: { orders: totals._count._all, quantity: totals._sum.totalQuantity ?? 0, amount: totals._sum.totalAmount ?? 0 },
    month: { orders: monthTotals._count._all, quantity: monthTotals._sum.totalQuantity ?? 0, amount: monthTotals._sum.totalAmount ?? 0, start: monthStart },
    recentQuotes,
    recentInquiries,
  };
}
