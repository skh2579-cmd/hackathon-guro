import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { NotFoundError, requireAdmin, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { optionalText, requireEmail, requirePhone, requireText, ValidationError } from "@/lib/validations/common";
import { pageArgs, paged } from "@/lib/utils/pagination";
import { logActivity } from "./activity";

export type ContactInput = {
  companyName?: string | null;
  contactName: string;
  phone: string;
  email: string;
};

export function validateContact(input: ContactInput) {
  return {
    companyName: optionalText(input.companyName, 100),
    contactName: requireText(input.contactName, "담당자명", 50),
    phone: requirePhone(input.phone),
    email: requireEmail(input.email),
  };
}

/**
 * 견적·문의 접수 시 고객 레코드 결정.
 * - 회원: 본인 고객 레코드 사용 (없으면 생성)
 * - 비회원: 새 고객 레코드 생성 — 회원 연결은 관리자가 확인 후 처리 (spec §8.4)
 */
export async function resolveCustomer(tx: Prisma.TransactionClient, actor: Actor, contact: ContactInput) {
  const data = validateContact(contact);
  if (actor) {
    const existing = await tx.customer.findUnique({ where: { userId: actor.userId } });
    if (existing) return existing;
    return tx.customer.create({ data: { ...data, userId: actor.userId } });
  }
  return tx.customer.create({ data });
}

// ---- 관리자 (spec §9.3) ----

export type CustomerStats = {
  orderCount: number;
  totalQuantity: number;
  totalAmount: number;
  firstInquiryAt: Date | null;
  lastOrderAt: Date | null;
};

/** 고객별 누적 통계 — 취소 주문 제외. 최초 문의일 = 견적·문의 중 가장 이른 날 */
async function statsFor(customerIds: string[]): Promise<Map<string, CustomerStats>> {
  const db = getDb();
  const [orders, quotes, inquiries] = await Promise.all([
    db.order.groupBy({
      by: ["customerId"],
      where: { customerId: { in: customerIds }, orderStatus: { not: "cancelled" } },
      _count: { _all: true },
      _sum: { totalQuantity: true, totalAmount: true },
      _max: { createdAt: true },
    }),
    db.quoteRequest.groupBy({ by: ["customerId"], where: { customerId: { in: customerIds } }, _min: { createdAt: true } }),
    db.inquiry.groupBy({ by: ["customerId"], where: { customerId: { in: customerIds } }, _min: { createdAt: true } }),
  ]);
  const map = new Map<string, CustomerStats>();
  for (const id of customerIds) {
    const o = orders.find((x) => x.customerId === id);
    const firsts = [quotes.find((x) => x.customerId === id)?._min.createdAt, inquiries.find((x) => x.customerId === id)?._min.createdAt].filter((d): d is Date => !!d);
    map.set(id, {
      orderCount: o?._count._all ?? 0,
      totalQuantity: o?._sum.totalQuantity ?? 0,
      totalAmount: o?._sum.totalAmount ?? 0,
      firstInquiryAt: firsts.length ? new Date(Math.min(...firsts.map((d) => d.getTime()))) : null,
      lastOrderAt: o?._max.createdAt ?? null,
    });
  }
  return map;
}

export async function listCustomers(actor: Actor, opts: { search?: string; page?: number } = {}) {
  requireAdmin(actor);
  const q = opts.search?.trim();
  const page = opts.page ?? 1;
  const where: Prisma.CustomerWhereInput | undefined = q
    ? {
        OR: [
          { companyName: { contains: q, mode: "insensitive" } },
          { contactName: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { phone: { contains: q } },
        ],
      }
    : undefined;
  const [rows, total] = await Promise.all([
    getDb().customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...pageArgs(page),
      include: { user: { select: { id: true, email: true } }, _count: { select: { orders: true, quoteRequests: true, inquiries: true } } },
    }),
    getDb().customer.count({ where }),
  ]);
  const stats = await statsFor(rows.map((r) => r.id));
  return paged(rows.map((r) => ({ ...r, stats: stats.get(r.id)! })), total, page);
}

export async function getCustomer(actor: Actor, id: string) {
  requireAdmin(actor);
  const customer = await getDb().customer.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, email: true, name: true, createdAt: true } },
      quoteRequests: { orderBy: { createdAt: "desc" } },
      orders: { orderBy: { createdAt: "desc" } },
      inquiries: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!customer) throw new NotFoundError();
  const stats = (await statsFor([customer.id])).get(customer.id)!;
  return { ...customer, stats };
}

export async function updateCustomer(actor: Actor, id: string, input: Partial<ContactInput> & { memo?: string | null }) {
  requireAdmin(actor);
  const current = await getDb().customer.findUnique({ where: { id } });
  if (!current) throw new NotFoundError();
  const contact = validateContact({
    companyName: input.companyName === undefined ? current.companyName : input.companyName,
    contactName: input.contactName ?? current.contactName,
    phone: input.phone ?? current.phone,
    email: input.email ?? current.email,
  });
  const memo = input.memo === undefined ? current.memo : optionalText(input.memo, 5000);
  return getDb().$transaction(async (tx) => {
    const updated = await tx.customer.update({ where: { id }, data: { ...contact, memo } });
    await logActivity(tx, actor, { action: "customer.update", targetType: "customer", targetId: id, summary: `고객 정보 수정: ${updated.contactName}` });
    return updated;
  });
}

/** 비회원 고객을 회원 계정에 연결 (spec §8.4 — 관리자가 고객 확인 후 처리). 해당 고객의 비회원 견적·문의도 회원에게 연결 */
export async function linkCustomerToUser(actor: Actor, customerId: string, userEmail: string) {
  requireAdmin(actor);
  const email = requireEmail(userEmail);
  return getDb().$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { email }, select: { id: true, customer: { select: { id: true } } } });
    if (!user) throw new ValidationError("해당 이메일로 가입한 회원이 없습니다.");
    if (user.customer && user.customer.id !== customerId) throw new ValidationError("이미 다른 고객 정보가 연결된 회원입니다.");
    const customer = await tx.customer.update({ where: { id: customerId }, data: { userId: user.id } });
    await tx.quoteRequest.updateMany({ where: { customerId, userId: null }, data: { userId: user.id } });
    await tx.inquiry.updateMany({ where: { customerId, userId: null }, data: { userId: user.id } });
    await logActivity(tx, actor, { action: "customer.link", targetType: "customer", targetId: customerId, summary: `회원 계정 연결: ${email}` });
    return customer;
  });
}
