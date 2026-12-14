"use server";
// 관리자 Server Actions (spec §9) — 모든 서비스 함수가 requireAdmin 으로 다시 검사하고, 변경은 작업 이력에 기록된다.

import { revalidatePath, updateTag } from "next/cache";
import type { InquiryStatus, OrderStatus, PaymentStatus, QuoteStatus, ReceiptType } from "@/generated/prisma/enums";
import { runAction, type ActionResult } from "@/lib/actions/result";
import { requireAdmin } from "@/lib/auth/actor";
import { getCurrentActor } from "@/lib/auth/server";
import type { UploadTarget } from "@/lib/storage";
import { ValidationError } from "@/lib/validations/common";
import { cleanupOrphanAssets, getAssetUrl } from "@/services/assets";
import { linkCustomerToUser, updateCustomer } from "@/services/customers";
import { approveDesign } from "@/services/designs";
import { updateInquiry } from "@/services/inquiries";
import { applyTrackingNumbers, updateOrderItemSizes, convertQuoteToOrder, previewTrackingImport, sendOrderEmail, updateOrder, updateOrderPayment, updateOrderShipping, updateOrderStatus } from "@/services/orders";
import { readSheet, SheetReadError } from "@/lib/sheet-read";
import { TrackingFileError, type TrackingMatch } from "@/lib/tracking-match";
import type { ShippingInput } from "@/lib/validations/shipping";
import {
  confirmPortfolioUpload,
  createPortfolio,
  deletePortfolio,
  PORTFOLIO_TAG,
  requestPortfolioUpload,
  updatePortfolio,
  type PortfolioInput,
} from "@/services/portfolio";
import { sendQuoteEmail, updateQuote } from "@/services/quotes";
import { SETTINGS_TAG, updateSiteSettings } from "@/services/settings";
import type { ContactInfo } from "@/constants/contact";

async function admin() {
  return requireAdmin(await getCurrentActor());
}

function parseDay(value: string | null | undefined): Date | null {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new ValidationError("날짜 형식이 올바르지 않습니다.");
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) throw new ValidationError("날짜 형식이 올바르지 않습니다.");
  return d;
}

function parseAmount(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(/[,\s원]/g, ""));
  if (!Number.isInteger(n) || n < 0) throw new ValidationError("금액은 0 이상의 정수(원)로 입력해 주세요.");
  return n;
}

// ---- 견적 ----

/**
 * 견적 저장. sendEmail 이면 저장 후 고객에게 견적 메일을 보낸다.
 * 메일이 실패해도 저장은 유지되며, 실패 사유는 mailError 로 따로 돌려준다.
 */
export async function adminUpdateQuote(
  id: string,
  input: { status: QuoteStatus; quotedAmount: string; adminMemo: string; customerNote: string; sendEmail: boolean },
): Promise<ActionResult<MailResult>> {
  return runAction(async () => {
    const actor = await admin();
    await updateQuote(actor, id, { status: input.status, quotedAmount: parseAmount(input.quotedAmount), adminMemo: input.adminMemo, customerNote: input.customerNote });
    const result = input.sendEmail ? await trySend(() => sendQuoteEmail(actor, id)) : {};
    revalidatePath("/admin", "layout");
    revalidatePath("/mypage/quotes");
    return result;
  });
}

/** 메일 발송 — 실패해도 앞선 저장은 유지하고 사유만 돌려준다 */
async function trySend(send: () => Promise<{ to: string }>): Promise<MailResult> {
  try {
    return { mailedTo: (await send()).to };
  } catch (e) {
    if (!(e instanceof ValidationError)) throw e;
    return { mailError: e.message };
  }
}
type MailResult = { mailedTo?: string; mailError?: string };

export async function adminConvertQuote(
  id: string,
  input: { totalAmount: string; dueDate: string; shirtColor: string; memo: string; sendEmail: boolean },
): Promise<ActionResult<{ orderId: string; orderNumber: string } & MailResult>> {
  return runAction(async () => {
    const actor = await admin();
    const amount = parseAmount(input.totalAmount);
    const order = await convertQuoteToOrder(actor, id, {
      totalAmount: amount ?? undefined,
      dueDate: parseDay(input.dueDate),
      shirtColor: input.shirtColor || null,
      memo: input.memo,
    });
    const mail = input.sendEmail ? await trySend(() => sendOrderEmail(actor, order.id, "confirmed")) : {};
    revalidatePath("/admin", "layout");
    revalidatePath("/mypage", "layout");
    return { orderId: order.id, orderNumber: order.orderNumber, ...mail };
  });
}

// ---- 주문 ----

/** 주문 상태 변경. 출고 완료로 바꾸면서 sendEmail 이면 출고 안내 메일 */
export async function adminUpdateOrderStatus(id: string, status: OrderStatus, memo: string, sendEmail = false): Promise<ActionResult<MailResult>> {
  return runAction(async () => {
    const actor = await admin();
    await updateOrderStatus(actor, id, status, memo);
    const mail = sendEmail && status === "shipped" ? await trySend(() => sendOrderEmail(actor, id, "shipped")) : {};
    revalidatePath("/admin", "layout");
    revalidatePath("/mypage", "layout");
    return mail;
  });
}

/** 결제·증빙 저장. sendEmail 이고 이번 저장으로 입금 확인이 되면 입금 확인 메일 발송 */
export async function adminUpdateOrderPayment(
  id: string,
  input: { paymentStatus: PaymentStatus; paidAmount: string; paidAt: string; depositorName: string; receiptType: ReceiptType; receiptInfo: string; receiptIssued: boolean; sendEmail: boolean },
): Promise<ActionResult<MailResult & { advanced: boolean }>> {
  return runAction(async () => {
    const actor = await admin();
    const { becamePaid, advanced } = await updateOrderPayment(actor, id, {
      paymentStatus: input.paymentStatus,
      paidAmount: parseAmount(input.paidAmount),
      paidAt: parseDay(input.paidAt),
      depositorName: input.depositorName,
      receiptType: input.receiptType,
      receiptInfo: input.receiptInfo,
      receiptIssued: input.receiptIssued,
    });
    const mail = input.sendEmail && becamePaid ? await trySend(() => sendOrderEmail(actor, id, "paid")) : {};
    revalidatePath("/admin", "layout");
    revalidatePath("/mypage", "layout");
    return { ...mail, advanced };
  });
}

/** 작업 항목 사이즈별 수량 (사이즈를 비우면 총 수량으로) */
export async function adminUpdateOrderItemSizes(itemId: string, input: { sizeQuantities: Record<string, string>; quantity: string }): Promise<ActionResult> {
  return runAction(async () => {
    await updateOrderItemSizes(await admin(), itemId, { sizeQuantities: input.sizeQuantities, quantity: Number(input.quantity) });
    revalidatePath("/admin", "layout");
    revalidatePath("/mypage", "layout");
    return undefined;
  });
}

/** 받는 방법·배송지·송장번호 저장 */
export async function adminUpdateOrderShipping(id: string, input: ShippingInput & { trackingNumber: string }): Promise<ActionResult> {
  return runAction(async () => {
    await updateOrderShipping(await admin(), id, input);
    revalidatePath("/admin", "layout");
    revalidatePath("/mypage", "layout");
    return undefined;
  });
}

/** 입금 안내 메일 (다시) 보내기 */
export async function adminSendPaymentGuide(id: string): Promise<ActionResult<MailResult>> {
  return runAction(async () => {
    const mail = await trySend(async () => sendOrderEmail(await admin(), id, "confirmed"));
    revalidatePath("/admin", "layout");
    return mail;
  });
}

export async function adminUpdateOrder(id: string, input: { dueDate: string; adminMemo: string }): Promise<ActionResult> {
  return runAction(async () => {
    await updateOrder(await admin(), id, { dueDate: parseDay(input.dueDate), adminMemo: input.adminMemo });
    revalidatePath("/admin", "layout");
    return undefined;
  });
}

// ---- 송장번호 일괄 입력 ----

// Server Action 요청 크기 기본 한도(1MB) 안 — 송장 결과 파일은 보통 수십 KB
const MAX_SHEET_BYTES = 950 * 1024;

/** 택배사 결과 파일 → 주문 연결 미리보기 (저장하지 않음) */
export async function adminPreviewTracking(formData: FormData): Promise<ActionResult<TrackingMatch[]>> {
  return runAction(async () => {
    const actor = await admin();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) throw new ValidationError("파일을 골라 주세요.");
    if (file.size > MAX_SHEET_BYTES) throw new ValidationError("파일이 너무 큽니다. (최대 950KB) 송장번호·받는 분·전화번호 열만 남겨 저장해 주세요.");
    let rows: string[][];
    try {
      rows = readSheet(file.name, new Uint8Array(await file.arrayBuffer()));
      return await previewTrackingImport(actor, rows);
    } catch (e) {
      if (e instanceof SheetReadError || e instanceof TrackingFileError) throw new ValidationError(e.message);
      throw e;
    }
  });
}

export type TrackingApplyResult = { orderNumber: string | null; ok: boolean; shipped: boolean; error?: string; mailedTo?: string; mailError?: string }[];

/** 송장번호 저장 (+ 출고 완료, 출고 안내 메일) */
export async function adminApplyTracking(items: { orderId: string; trackingNumber: string }[], opts: { markShipped: boolean; sendEmail: boolean }): Promise<ActionResult<TrackingApplyResult>> {
  return runAction(async () => {
    const actor = await admin();
    const results = await applyTrackingNumbers(actor, items, { markShipped: opts.markShipped });
    const out: TrackingApplyResult = [];
    for (const r of results) {
      const mail = opts.sendEmail && r.shipped ? await trySend(() => sendOrderEmail(actor, r.orderId, "shipped")) : {};
      out.push({ orderNumber: r.orderNumber, ok: r.ok, shipped: r.shipped, error: r.error, ...mail });
    }
    revalidatePath("/admin", "layout");
    revalidatePath("/mypage", "layout");
    return out;
  });
}

// ---- 문의 ----

export async function adminUpdateInquiry(id: string, input: { status: InquiryStatus; adminMemo: string }): Promise<ActionResult> {
  return runAction(async () => {
    await updateInquiry(await admin(), id, input);
    revalidatePath("/admin", "layout");
    return undefined;
  });
}

// ---- 고객 ----

export async function adminUpdateCustomer(id: string, input: { companyName: string; contactName: string; phone: string; email: string; memo: string }): Promise<ActionResult> {
  return runAction(async () => {
    await updateCustomer(await admin(), id, input);
    revalidatePath("/admin", "layout");
    return undefined;
  });
}

export async function adminLinkCustomer(id: string, email: string): Promise<ActionResult> {
  return runAction(async () => {
    await linkCustomerToUser(await admin(), id, email);
    revalidatePath("/admin", "layout");
    return undefined;
  });
}

// ---- 디자인 / 파일 ----

export async function adminApproveDesign(id: string): Promise<ActionResult> {
  return runAction(async () => {
    await approveDesign(await admin(), id);
    revalidatePath("/admin", "layout");
    return undefined;
  });
}

/** 원본·첨부 파일 다운로드용 서명 URL (10분) */
export async function adminFileUrl(assetId: string): Promise<ActionResult<{ url: string; filename: string }>> {
  return runAction(async () => {
    const file = await getAssetUrl(await admin(), assetId, 600);
    return { url: file.url, filename: file.originalFilename };
  });
}

// ---- 포트폴리오 ----

export async function adminStartPortfolioUpload(input: { filename: string; size: number; contentType: string }): Promise<ActionResult<{ key: string; upload: UploadTarget }>> {
  return runAction(async () => requestPortfolioUpload(await admin(), input));
}

export async function adminFinishPortfolioUpload(input: { key: string; filename: string }): Promise<ActionResult<{ url: string }>> {
  return runAction(async () => confirmPortfolioUpload(await admin(), input));
}

export async function adminSavePortfolio(id: string | null, input: PortfolioInput): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await admin();
    if (id) await updatePortfolio(actor, id, input);
    else await createPortfolio(actor, input);
    updateTag(PORTFOLIO_TAG); // 공개 포트폴리오 즉시 반영
    revalidatePath("/admin/portfolio");
    return undefined;
  });
}

export async function adminDeletePortfolio(id: string): Promise<ActionResult> {
  return runAction(async () => {
    await deletePortfolio(await admin(), id);
    updateTag(PORTFOLIO_TAG);
    revalidatePath("/admin/portfolio");
    return undefined;
  });
}

// ---- 설정 ----

export async function adminUpdateSettings(input: ContactInfo): Promise<ActionResult> {
  return runAction(async () => {
    await updateSiteSettings(await admin(), input);
    updateTag(SETTINGS_TAG); // 연락처·카카오톡 버튼 즉시 반영
    revalidatePath("/admin/settings");
    return undefined;
  });
}

export async function adminCleanupFiles(): Promise<ActionResult<{ unlinked: number; untracked: number }>> {
  return runAction(async () => cleanupOrphanAssets(await admin()));
}
