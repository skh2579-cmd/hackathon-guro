import "server-only";
import { PRINT_SIDE_LABELS, QUOTE_STATUS_LABELS } from "@/constants/statuses";
import type { Prisma } from "@/generated/prisma/client";
import { pageArgs, paged } from "@/lib/utils/pagination";
import { logActivity } from "./activity";
import type { PrintSideOption, QuoteStatus } from "@/generated/prisma/enums";
import { NotFoundError, ownerFilter, requireAdmin, requireUser, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { optionalAmount, optionalText, requireOneOf, requirePositiveInt, requireText, ValidationError } from "@/lib/validations/common";
import { claimableAttachmentIds } from "./assets";
import { resolveCustomer, type ContactInput } from "./customers";
import { MAX_QUOTE_ATTACHMENTS } from "@/lib/validations/upload-policy";
import { nextNumber } from "./sequences";
import { loadSiteSettings } from "./settings";
import { adminNotifyRecipients, isMailConfigured, MailError, sendMail } from "@/lib/mail";
import { siteUrl } from "@/lib/site-url";
import { formatDay, formatKRW } from "@/lib/utils/format";

const PRINT_SIDES: PrintSideOption[] = ["front", "back", "both"];
/** 관리자가 직접 지정할 수 있는 견적 상태 — '주문 전환'은 convertQuoteToOrder 로만 */
const EDITABLE_QUOTE_STATUSES: QuoteStatus[] = ["received", "reviewing", "consulting", "sent", "approved", "rejected"];

export type QuoteInput = ContactInput & {
  clothingType: string;
  quantity: number;
  printSide: PrintSideOption;
  printSize?: string | null;
  desiredDueDate?: Date | null;
  requestContent?: string | null;
  designId?: string | null;
  /** 업로드·확인된 첨부 파일 (design_assets id, spec §7.2 디자인 파일) */
  attachmentIds?: string[];
  /** spec §7.2 개인정보 수집 동의 (필수) */
  privacyConsent: boolean;
};

/** 견적 접수 — 회원·비회원 모두 가능 (spec §8.4, §11.2) */
export async function createQuote(actor: Actor, input: QuoteInput) {
  if (input.privacyConsent !== true) throw new ValidationError("개인정보 수집에 동의해 주세요.");
  const data = {
    clothingType: requireText(input.clothingType, "의류 종류", 50),
    quantity: requirePositiveInt(input.quantity, "수량", 100_000),
    printSide: requireOneOf(input.printSide, PRINT_SIDES, "인쇄 면"),
    printSize: optionalText(input.printSize, 100),
    desiredDueDate: input.desiredDueDate ?? null,
    requestContent: optionalText(input.requestContent, 5000),
  };

  return getDb().$transaction(async (tx) => {
    // 디자인 연결은 본인 디자인만 (spec §7.3)
    let designId: string | null = null;
    if (input.designId) {
      const user = requireUser(actor);
      const design = await tx.design.findFirst({ where: { id: input.designId, userId: user.userId } });
      if (!design) throw new ValidationError("연결할 디자인을 찾을 수 없습니다.");
      designId = design.id;
      await tx.design.update({ where: { id: design.id }, data: { status: design.status === "approved" ? "approved" : "submitted" } });
    }
    const attachmentIds = input.attachmentIds ?? [];
    if (attachmentIds.length > MAX_QUOTE_ATTACHMENTS) throw new ValidationError(`첨부 파일은 최대 ${MAX_QUOTE_ATTACHMENTS}개까지 가능합니다.`);
    const claimed = await claimableAttachmentIds(tx, actor, attachmentIds);
    const customer = await resolveCustomer(tx, actor, input);
    const quote = await tx.quoteRequest.create({
      data: {
        ...data,
        quoteNumber: await nextNumber(tx, "quote"),
        customerId: customer.id,
        userId: actor?.userId ?? null,
        designId,
        privacyConsentAt: new Date(),
      },
    });
    if (claimed.length) await tx.designAsset.updateMany({ where: { id: { in: claimed } }, data: { quoteId: quote.id } });
    return quote;
  });
}

/** 본인 견적 목록 (spec §8.2) */
export async function listMyQuotes(actor: Actor) {
  const user = requireUser(actor);
  return getDb().quoteRequest.findMany({ where: { userId: user.userId }, orderBy: { createdAt: "desc" } });
}

/** 견적 상세 — 본인 또는 관리자. 다른 고객 견적은 존재 여부도 알리지 않음 */
export async function getQuote(actor: Actor, id: string) {
  const quote = await getDb().quoteRequest.findFirst({
    where: { id, ...ownerFilter(actor) },
    include: {
      customer: true,
      design: true,
      order: { select: { id: true, orderNumber: true } },
      attachments: { select: { id: true, originalFilename: true, fileSize: true, mimeType: true } },
    },
  });
  if (!quote) throw new NotFoundError();
  return quote;
}

// ---- 관리자 (spec §7.5, §9.4) ----

export async function listAllQuotes(actor: Actor, opts: { status?: QuoteStatus; search?: string; page?: number } = {}) {
  requireAdmin(actor);
  const page = opts.page ?? 1;
  const q = opts.search?.trim();
  const where: Prisma.QuoteRequestWhereInput = {
    ...(opts.status ? { status: opts.status } : {}),
    ...(q
      ? {
          OR: [
            { quoteNumber: { contains: q, mode: "insensitive" } },
            { customer: { contactName: { contains: q, mode: "insensitive" } } },
            { customer: { companyName: { contains: q, mode: "insensitive" } } },
            { customer: { phone: { contains: q } } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    getDb().quoteRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...pageArgs(page),
      include: { customer: { select: { companyName: true, contactName: true } }, design: { select: { designNumber: true } }, _count: { select: { attachments: true } } },
    }),
    getDb().quoteRequest.count({ where }),
  ]);
  return paged(items, total, page);
}

/** 견적 상세 (관리자) — 고객, 디자인, 첨부, 주문, 작업 이력 */
export async function getQuoteForAdmin(actor: Actor, id: string) {
  requireAdmin(actor);
  const quote = await getDb().quoteRequest.findUnique({
    where: { id },
    include: {
      customer: true,
      user: { select: { email: true, name: true } },
      design: { include: { assets: { select: { id: true, assetType: true, originalFilename: true, fileSize: true } } } },
      order: { select: { id: true, orderNumber: true, orderStatus: true } },
      attachments: { select: { id: true, originalFilename: true, fileSize: true, mimeType: true } },
    },
  });
  if (!quote) throw new NotFoundError();
  return quote;
}

export async function updateQuote(
  actor: Actor,
  id: string,
  input: { status?: QuoteStatus; quotedAmount?: number | null; adminMemo?: string | null; customerNote?: string | null },
) {
  requireAdmin(actor);
  return getDb().$transaction(async (tx) => {
    const current = await tx.quoteRequest.findUnique({ where: { id } });
    if (!current) throw new NotFoundError();
    if (current.status === "converted") throw new ValidationError("주문으로 전환된 견적은 수정할 수 없습니다.");
    const data = {
      status: input.status === undefined ? undefined : requireOneOf(input.status, EDITABLE_QUOTE_STATUSES, "견적 상태"),
      quotedAmount: input.quotedAmount === undefined ? undefined : optionalAmount(input.quotedAmount, "견적 금액"),
      adminMemo: input.adminMemo === undefined ? undefined : optionalText(input.adminMemo, 5000),
      customerNote: input.customerNote === undefined ? undefined : optionalText(input.customerNote, 2000),
    };
    const updated = await tx.quoteRequest.update({ where: { id }, data });
    const changes: string[] = [];
    if (data.status !== undefined && data.status !== current.status) changes.push(`상태 ${QUOTE_STATUS_LABELS[current.status]} → ${QUOTE_STATUS_LABELS[data.status]}`);
    if (data.quotedAmount !== undefined && data.quotedAmount !== current.quotedAmount) changes.push(`금액 ${current.quotedAmount ?? "-"} → ${data.quotedAmount ?? "-"}`);
    if (data.adminMemo !== undefined && data.adminMemo !== current.adminMemo) changes.push("상담 메모 수정");
    if (data.customerNote !== undefined && data.customerNote !== current.customerNote) changes.push("고객 안내 메시지 수정");
    if (changes.length) {
      await logActivity(tx, actor, { action: "quote.update", targetType: "quote", targetId: id, summary: `${current.quoteNumber}: ${changes.join(", ")}` });
    }
    return updated;
  });
}

/** 견적 메일을 받을 고객 주소 — 견적 접수 때 입력한 이메일, 없으면 회원 계정 이메일 */
export function quoteRecipient(quote: { customer: { email: string }; user: { email: string } | null }): string | null {
  return quote.customer.email.trim() || quote.user?.email || null;
}

/**
 * 견적 안내 메일 발송 (관리자). 금액·고객 안내 메시지를 담아 고객에게 보낸다.
 * 메일을 보내지 못하면 ValidationError — 견적 저장과는 별개라 호출 쪽에서 저장 결과와 따로 알린다.
 */
export async function sendQuoteEmail(actor: Actor, id: string): Promise<{ to: string }> {
  requireAdmin(actor);
  const quote = await getDb().quoteRequest.findUnique({ where: { id }, include: { customer: true, user: { select: { email: true } } } });
  if (!quote) throw new NotFoundError();
  if (quote.quotedAmount === null) throw new ValidationError("견적 금액을 입력한 뒤 메일을 보낼 수 있습니다.");
  const to = quoteRecipient(quote);
  if (!to) throw new ValidationError("고객 이메일이 없어 메일을 보낼 수 없습니다. 전화·문자로 안내해 주세요.");
  if (!isMailConfigured()) throw new ValidationError("메일 설정(RESEND_API_KEY, MAIL_FROM)이 없어 메일을 보낼 수 없습니다.");

  const [contact, site] = [await loadSiteSettings(), siteUrl()];
  const lines = [
    `안녕하세요, ${quote.customer.contactName}님. TWO&ART입니다.`,
    "요청하신 견적을 안내해 드립니다.",
    "",
    `견적 번호: ${quote.quoteNumber}`,
    `의류: ${quote.clothingType} · ${quote.quantity.toLocaleString("ko-KR")}장`,
    `인쇄: ${quote.printingMethod} · ${PRINT_SIDE_LABELS[quote.printSide]}${quote.printSize ? ` · ${quote.printSize}` : ""}`,
    `희망 납기: ${formatDay(quote.desiredDueDate)}`,
    `견적 금액: ${formatKRW(quote.quotedAmount)}`,
  ];
  if (quote.customerNote) lines.push("", "[안내 사항]", quote.customerNote);
  if (quote.userId) lines.push("", `견적 내역은 마이페이지에서도 확인하실 수 있습니다: ${site}/mypage/quotes`);
  lines.push("", "진행을 원하시거나 궁금한 점이 있으시면 이 메일에 회신하시거나 아래 연락처로 문의해 주세요.");
  if (contact.phone) lines.push(`전화: ${contact.phone}`);
  if (contact.email) lines.push(`이메일: ${contact.email}`);
  if (contact.businessHours) lines.push(`상담 시간: ${contact.businessHours}`);
  lines.push("", "감사합니다.", "TWO&ART PRINT STUDIO");

  try {
    await sendMail({
      to,
      subject: `[TWO&ART] 견적 안내 ${quote.quoteNumber} — ${formatKRW(quote.quotedAmount)}`,
      text: lines.join("\n"),
      replyTo: contact.email ?? adminNotifyRecipients()[0],
    });
  } catch (e) {
    console.error("[mail] 견적 메일 실패", e);
    if (e instanceof MailError && e.status === 403) {
      throw new ValidationError("메일 도메인 인증 전이라 고객에게 보낼 수 없습니다. 도메인을 Resend에 인증하고 MAIL_FROM을 바꾸면 발송됩니다. (지금은 Resend 가입 메일로만 발송 가능)");
    }
    throw new ValidationError("메일 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
  }
  await logActivity(getDb(), actor, { action: "quote.email", targetType: "quote", targetId: id, summary: `${quote.quoteNumber}: 견적 메일 발송 → ${to} (${formatKRW(quote.quotedAmount)})` });
  return { to };
}
