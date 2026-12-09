import "server-only";
import type { InquiryStatus } from "@/generated/prisma/enums";
import { NotFoundError, ownerFilter, requireAdmin, requireUser, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { optionalText, requireOneOf, requireText, ValidationError } from "@/lib/validations/common";
import { resolveCustomer, type ContactInput } from "./customers";

const INQUIRY_STATUSES: InquiryStatus[] = ["new", "checking", "answered", "closed"];

export type InquiryInput = ContactInput & {
  inquiryType: string;
  subject: string;
  content: string;
  privacyConsent: boolean;
};

/** 문의 등록 — 회원·비회원 모두 가능 */
export async function createInquiry(actor: Actor, input: InquiryInput) {
  if (input.privacyConsent !== true) throw new ValidationError("개인정보 수집에 동의해 주세요.");
  const data = {
    inquiryType: requireText(input.inquiryType, "문의 유형", 30),
    subject: requireText(input.subject, "제목", 200),
    content: requireText(input.content, "문의 내용", 5000),
  };
  return getDb().$transaction(async (tx) => {
    const customer = await resolveCustomer(tx, actor, input);
    return tx.inquiry.create({ data: { ...data, customerId: customer.id, userId: actor?.userId ?? null } });
  });
}

export async function listMyInquiries(actor: Actor) {
  const user = requireUser(actor);
  return getDb().inquiry.findMany({ where: { userId: user.userId }, orderBy: { createdAt: "desc" } });
}

export async function getInquiry(actor: Actor, id: string) {
  const inquiry = await getDb().inquiry.findFirst({ where: { id, ...ownerFilter(actor) }, include: { customer: true } });
  if (!inquiry) throw new NotFoundError();
  return inquiry;
}

// ---- 관리자 (spec §9.7) ----

export async function listAllInquiries(actor: Actor, filter: { status?: InquiryStatus } = {}) {
  requireAdmin(actor);
  return getDb().inquiry.findMany({
    where: filter.status ? { status: filter.status } : undefined,
    orderBy: { createdAt: "desc" },
    include: { customer: { select: { companyName: true, contactName: true } } },
  });
}

export async function updateInquiry(actor: Actor, id: string, input: { status?: InquiryStatus; adminMemo?: string | null }) {
  requireAdmin(actor);
  return getDb().inquiry.update({
    where: { id },
    data: {
      status: input.status === undefined ? undefined : requireOneOf(input.status, INQUIRY_STATUSES, "문의 상태"),
      adminMemo: input.adminMemo === undefined ? undefined : optionalText(input.adminMemo, 5000),
    },
  });
}
