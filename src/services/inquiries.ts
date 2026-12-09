import "server-only";
import { INQUIRY_STATUS_LABELS } from "@/constants/statuses";
import type { Prisma } from "@/generated/prisma/client";
import { pageArgs, paged } from "@/lib/utils/pagination";
import { logActivity } from "./activity";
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

export async function listAllInquiries(actor: Actor, opts: { status?: InquiryStatus; search?: string; page?: number } = {}) {
  requireAdmin(actor);
  const page = opts.page ?? 1;
  const q = opts.search?.trim();
  const where: Prisma.InquiryWhereInput = {
    ...(opts.status ? { status: opts.status } : {}),
    ...(q
      ? {
          OR: [
            { subject: { contains: q, mode: "insensitive" } },
            { customer: { contactName: { contains: q, mode: "insensitive" } } },
            { customer: { companyName: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    getDb().inquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...pageArgs(page),
      include: { customer: { select: { companyName: true, contactName: true } }, assignedTo: { select: { name: true } } },
    }),
    getDb().inquiry.count({ where }),
  ]);
  return paged(items, total, page);
}

export async function getInquiryForAdmin(actor: Actor, id: string) {
  requireAdmin(actor);
  const inquiry = await getDb().inquiry.findUnique({
    where: { id },
    include: { customer: true, user: { select: { email: true } }, assignedTo: { select: { id: true, name: true } } },
  });
  if (!inquiry) throw new NotFoundError();
  return inquiry;
}

/** 문의 처리 — 상태·답변 메모 변경. 처리한 관리자를 담당자로 기록 (spec §9.7 처리 담당자) */
export async function updateInquiry(actor: Actor, id: string, input: { status?: InquiryStatus; adminMemo?: string | null }) {
  const admin = requireAdmin(actor);
  return getDb().$transaction(async (tx) => {
    const current = await tx.inquiry.findUnique({ where: { id } });
    if (!current) throw new NotFoundError();
    const data = {
      status: input.status === undefined ? undefined : requireOneOf(input.status, INQUIRY_STATUSES, "문의 상태"),
      adminMemo: input.adminMemo === undefined ? undefined : optionalText(input.adminMemo, 5000),
      assignedToId: admin.userId,
    };
    const updated = await tx.inquiry.update({ where: { id }, data });
    const changes: string[] = [];
    if (data.status !== undefined && data.status !== current.status) changes.push(`상태 ${INQUIRY_STATUS_LABELS[current.status]} → ${INQUIRY_STATUS_LABELS[data.status]}`);
    if (data.adminMemo !== undefined && data.adminMemo !== current.adminMemo) changes.push("답변 메모 수정");
    if (changes.length) await logActivity(tx, actor, { action: "inquiry.update", targetType: "inquiry", targetId: id, summary: `문의 "${current.subject.slice(0, 40)}": ${changes.join(", ")}` });
    return updated;
  });
}
