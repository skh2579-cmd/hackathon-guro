import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { NotFoundError, requireAdmin, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { optionalText, requireEmail, requirePhone, requireText } from "@/lib/validations/common";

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

export async function listCustomers(actor: Actor, search?: string) {
  requireAdmin(actor);
  const q = search?.trim();
  return getDb().customer.findMany({
    where: q
      ? {
          OR: [
            { companyName: { contains: q, mode: "insensitive" } },
            { contactName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { orders: true, quoteRequests: true, inquiries: true } } },
  });
}

export async function getCustomer(actor: Actor, id: string) {
  requireAdmin(actor);
  const customer = await getDb().customer.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, email: true, createdAt: true } },
      quoteRequests: { orderBy: { createdAt: "desc" } },
      orders: { orderBy: { createdAt: "desc" } },
      inquiries: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!customer) throw new NotFoundError();
  return customer;
}

export async function updateCustomer(actor: Actor, id: string, input: Partial<ContactInput> & { memo?: string | null }) {
  requireAdmin(actor);
  const current = await getDb().customer.findUnique({ where: { id } });
  if (!current) throw new NotFoundError();
  const contact = validateContact({
    companyName: input.companyName ?? current.companyName,
    contactName: input.contactName ?? current.contactName,
    phone: input.phone ?? current.phone,
    email: input.email ?? current.email,
  });
  return getDb().customer.update({ where: { id }, data: { ...contact, memo: optionalText(input.memo ?? current.memo, 5000) } });
}

/** 비회원 고객을 회원 계정에 연결 (spec §8.4 — 관리자가 고객 확인 후 처리) */
export async function linkCustomerToUser(actor: Actor, customerId: string, userId: string) {
  requireAdmin(actor);
  return getDb().$transaction(async (tx) => {
    const customer = await tx.customer.update({ where: { id: customerId }, data: { userId } });
    await tx.quoteRequest.updateMany({ where: { customerId, userId: null }, data: { userId } });
    await tx.inquiry.updateMany({ where: { customerId, userId: null }, data: { userId } });
    return customer;
  });
}
