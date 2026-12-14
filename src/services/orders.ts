import "server-only";
import { BANK_ACCOUNT, COURIER } from "@/constants/business";
import { DELIVERY_METHOD_LABELS, ORDER_STATUS_LABELS, PAYMENT_DUE_DAYS, PAYMENT_STATUS_LABELS, PRINT_SIDE_LABELS, RECEIPT_TYPE_LABELS } from "@/constants/statuses";
import { Prisma } from "@/generated/prisma/client";
import { pageArgs, paged } from "@/lib/utils/pagination";
import { logActivity } from "./activity";
import type { OrderStatus, PaymentStatus, ReceiptType } from "@/generated/prisma/enums";
import { isAdmin, NotFoundError, requireAdmin, requireUser, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { optionalAmount, optionalText, requireOneOf, requirePositiveInt, ValidationError } from "@/lib/validations/common";
import { formatSizes, parseSizeQuantities, sizeTotal } from "@/lib/sizes";
import { nextNumber } from "./sequences";
import { customerEmail, sendCustomerMail } from "./customer-mail";
import { loadSiteSettings } from "./settings";
import { siteUrl } from "@/lib/site-url";
import { matchTracking, type TrackingMatch } from "@/lib/tracking-match";
import { formatAddress, hasShippingAddress, parseShipping, type ShippingInput } from "@/lib/validations/shipping";
import { formatDay, formatKRW } from "@/lib/utils/format";

const DAY_MS = 24 * 60 * 60 * 1000;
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
        // 견적 때 받은 받는 방법·배송지를 그대로 (주문에서 고객·관리자가 보완)
        deliveryMethod: quote.deliveryMethod,
        recipientName: quote.recipientName,
        recipientPhone: quote.recipientPhone,
        postalCode: quote.postalCode,
        address: quote.address,
        addressDetail: quote.addressDetail,
        deliveryMemo: quote.deliveryMemo,
        items: {
          create: {
            clothingType: quote.clothingType,
            shirtColor: input.shirtColor ?? null,
            printingMethod: quote.printingMethod,
            quantity: quote.quantity,
            printSide: quote.printSide,
            designId: quote.designId,
            sizeQuantities: quote.sizeQuantities ?? undefined,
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

/** 결제 필터 — overdue: 입금 기한이 지난 입금 대기 (취소 제외) */
export type PaymentFilter = PaymentStatus | "overdue";

export function paymentWhere(filter: PaymentFilter | undefined, now = new Date()): Prisma.OrderWhereInput {
  if (!filter) return {};
  if (filter !== "overdue") return { paymentStatus: filter };
  return { paymentStatus: "pending", orderStatus: { not: "cancelled" }, confirmedAt: { lt: new Date(now.getTime() - PAYMENT_DUE_DAYS * DAY_MS) } };
}

export async function listAllOrders(actor: Actor, opts: { status?: OrderStatus; payment?: PaymentFilter; search?: string; page?: number } = {}) {
  requireAdmin(actor);
  const page = opts.page ?? 1;
  const q = opts.search?.trim();
  const where: Prisma.OrderWhereInput = {
    ...(opts.status ? { orderStatus: opts.status } : {}),
    ...paymentWhere(opts.payment),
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
      customer: { include: { user: { select: { email: true } } } },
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

// ---- 결제 (무통장 입금 관리) ----

const PAYMENT_STATUSES: PaymentStatus[] = ["pending", "paid", "refunded"];
const RECEIPT_TYPES: ReceiptType[] = ["none", "tax_invoice", "cash_receipt"];

/** 입금 기한 — 주문 확정일로부터 7일 (이용안내 기준) */
export function paymentDueDate(order: { confirmedAt: Date | null; createdAt: Date }): Date {
  return new Date((order.confirmedAt ?? order.createdAt).getTime() + PAYMENT_DUE_DAYS * DAY_MS);
}

/** 입금 대기인데 기한이 지난 주문 (취소된 주문 제외). 자동 취소는 하지 않고 관리자에게 표시만 한다 */
export function isPaymentOverdue(order: { paymentStatus: PaymentStatus; orderStatus: OrderStatus; confirmedAt: Date | null; createdAt: Date }, now = new Date()): boolean {
  return order.paymentStatus === "pending" && order.orderStatus !== "cancelled" && now > paymentDueDate(order);
}

function validateReceipt(type: unknown, info: unknown): { receiptType: ReceiptType; receiptInfo: string | null } {
  const receiptType = requireOneOf(type, RECEIPT_TYPES, "증빙 종류");
  if (receiptType === "none") return { receiptType, receiptInfo: null };
  const receiptInfo = optionalText(info, 300);
  if (!receiptInfo) {
    throw new ValidationError(receiptType === "tax_invoice" ? "세금계산서를 받을 사업자등록번호와 이메일을 입력해 주세요." : "현금영수증을 받을 휴대폰 번호 또는 사업자등록번호를 입력해 주세요.");
  }
  return { receiptType, receiptInfo };
}

export type OrderPaymentInput = {
  paymentStatus: PaymentStatus;
  /** 입금 확인·환불일 때 입금액. 비우면 주문 금액 */
  paidAmount?: number | null;
  /** 입금일. 비우면 지금 */
  paidAt?: Date | null;
  depositorName?: string | null;
  receiptType: ReceiptType;
  receiptInfo?: string | null;
  /** 증빙 발행 완료 여부 */
  receiptIssued: boolean;
};

/**
 * 결제·증빙 정보 저장 (관리자).
 * becamePaid: 이번 저장으로 '입금 확인'이 되었는지 (입금 확인 메일용)
 * advanced: 그래서 주문이 '주문 확정' → '제작 대기'로 넘어갔는지
 */
export async function updateOrderPayment(actor: Actor, id: string, input: OrderPaymentInput) {
  requireAdmin(actor);
  return getDb().$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id } });
    if (!current) throw new NotFoundError();
    const paymentStatus = requireOneOf(input.paymentStatus, PAYMENT_STATUSES, "결제 상태");

    let paidAmount: number | null = null;
    let paidAt: Date | null = null;
    if (paymentStatus !== "pending") {
      paidAmount = optionalAmount(input.paidAmount ?? current.paidAmount ?? current.totalAmount, "입금액");
      if (!paidAmount) throw new ValidationError("입금액을 입력해 주세요.");
      paidAt = input.paidAt ?? current.paidAt ?? new Date();
    }
    const receipt = validateReceipt(input.receiptType, input.receiptInfo);
    const receiptIssuedAt = receipt.receiptType !== "none" && input.receiptIssued ? (current.receiptIssuedAt ?? new Date()) : null;
    const depositorName = optionalText(input.depositorName, 50);
    const becamePaid = current.paymentStatus !== "paid" && paymentStatus === "paid";
    // 입금 확인 시 '주문 확정' 주문은 '제작 대기'로 자동 진행 (다른 상태는 그대로)
    const advanced = becamePaid && current.orderStatus === "confirmed";

    const updated = await tx.order.update({
      where: { id },
      data: {
        paymentStatus,
        paidAmount,
        paidAt,
        depositorName,
        ...receipt,
        receiptIssuedAt,
        ...(advanced
          ? { orderStatus: "waiting" as const, statusLogs: { create: { previousStatus: "confirmed" as const, newStatus: "waiting" as const, changedById: actor?.userId ?? null, memo: "입금 확인" } } }
          : {}),
      },
    });

    const changes: string[] = [];
    if (advanced) changes.push(`상태 ${ORDER_STATUS_LABELS.confirmed} → ${ORDER_STATUS_LABELS.waiting} (입금 확인)`);
    if (paymentStatus !== current.paymentStatus) {
      changes.push(`결제 ${PAYMENT_STATUS_LABELS[current.paymentStatus]} → ${PAYMENT_STATUS_LABELS[paymentStatus]}${paidAmount ? ` (${paidAmount.toLocaleString()}원)` : ""}`);
    } else if (paidAmount !== current.paidAmount) {
      changes.push(`입금액 ${current.paidAmount?.toLocaleString() ?? "-"} → ${paidAmount?.toLocaleString() ?? "-"}`);
    }
    if (depositorName !== current.depositorName) changes.push(`입금자명 ${depositorName ?? "-"}`);
    if (receipt.receiptType !== current.receiptType || receipt.receiptInfo !== current.receiptInfo) changes.push(`증빙 ${RECEIPT_TYPE_LABELS[receipt.receiptType]}`);
    if (!!receiptIssuedAt !== !!current.receiptIssuedAt) changes.push(receiptIssuedAt ? "증빙 발행 완료" : "증빙 발행 취소");
    if (changes.length) {
      await logActivity(tx, actor, { action: "order.payment", targetType: "order", targetId: id, summary: `${current.orderNumber}: ${changes.join(", ")}` });
    }
    return { order: updated, becamePaid, advanced };
  });
}

/** 고객이 입금자명·증빙 요청을 알려줌 (본인 주문, 입금 대기일 때만) */
export async function submitMyPaymentInfo(actor: Actor, id: string, input: { depositorName?: string | null; receiptType: ReceiptType; receiptInfo?: string | null }) {
  const user = requireUser(actor);
  const order = await getDb().order.findFirst({ where: { id, customer: { userId: user.userId } } });
  if (!order) throw new NotFoundError();
  if (order.paymentStatus !== "pending" || order.orderStatus === "cancelled") {
    throw new ValidationError("입금이 확인되었거나 취소된 주문은 여기서 바꿀 수 없습니다. 고객센터로 문의해 주세요.");
  }
  const receipt = validateReceipt(input.receiptType, input.receiptInfo);
  const depositorName = optionalText(input.depositorName, 50);
  return getDb().$transaction(async (tx) => {
    const updated = await tx.order.update({ where: { id }, data: { depositorName, ...receipt } });
    await logActivity(tx, actor, {
      action: "order.payment_info",
      targetType: "order",
      targetId: id,
      summary: `${order.orderNumber}: 고객이 입금 정보 입력 (입금자명 ${depositorName ?? "-"}, 증빙 ${RECEIPT_TYPE_LABELS[receipt.receiptType]})`,
    });
    return updated;
  });
}

export type OrderEmailKind = "confirmed" | "paid" | "shipped";
const ORDER_EMAIL_LABELS: Record<OrderEmailKind, string> = { confirmed: "입금 안내", paid: "입금 확인", shipped: "출고 안내" };

/**
 * 고객 안내 메일 (관리자).
 * - confirmed: 주문 확정 · 입금 안내 (계좌, 금액, 기한)
 * - paid: 입금 확인 · 제작 시작 안내
 * - shipped: 출고 안내 (택배: 송장번호·배송 조회 / 방문 수령: 수령 안내)
 */
export async function sendOrderEmail(actor: Actor, id: string, kind: OrderEmailKind): Promise<{ to: string }> {
  requireAdmin(actor);
  const order = await getDb().order.findUnique({
    where: { id },
    include: { customer: { include: { user: { select: { email: true } } } }, items: true },
  });
  if (!order) throw new NotFoundError();
  if (kind === "paid" && order.paymentStatus !== "paid") throw new ValidationError("입금 확인된 주문만 입금 확인 메일을 보낼 수 있습니다.");
  if (kind === "confirmed" && order.paymentStatus !== "pending") throw new ValidationError("입금 대기 중인 주문만 입금 안내 메일을 보낼 수 있습니다.");
  if (kind === "shipped" && order.orderStatus !== "shipped") throw new ValidationError("출고 완료된 주문만 출고 안내 메일을 보낼 수 있습니다.");

  const member = !!order.customer.userId;
  const items = order.items.map(
    (i) => `${i.clothingType} · ${i.quantity.toLocaleString("ko-KR")}장${formatSizes(i.sizeQuantities) ? ` (${formatSizes(i.sizeQuantities)})` : ""} · ${i.printingMethod} ${PRINT_SIDE_LABELS[i.printSide]}`,
  );
  const lines = [`안녕하세요, ${order.customer.contactName}님. TWO&ART입니다.`];
  let subject: string;
  if (kind === "confirmed") {
    subject = `[TWO&ART] 주문 확정 및 입금 안내 ${order.orderNumber} — ${formatKRW(order.totalAmount)}`;
    lines.push(
      "주문이 확정되었습니다. 아래 계좌로 입금해 주시면 확인 후 제작을 시작합니다.",
      "",
      `주문 번호: ${order.orderNumber}`,
      ...items.map((t) => `작업: ${t}`),
      `납기 예정일: ${formatDay(order.dueDate)}`,
      `결제 금액: ${formatKRW(order.totalAmount)}`,
      "",
      ...shippingLines(order, (await loadSiteSettings()).address),
      "",
      "[입금 계좌]",
      `${BANK_ACCOUNT.bank} ${BANK_ACCOUNT.number} (예금주 ${BANK_ACCOUNT.holder})`,
      `입금 기한: ${formatDay(paymentDueDate(order))}까지 (기한 내 입금되지 않으면 주문이 취소될 수 있습니다)`,
      BANK_ACCOUNT.note,
      "",
      member
        ? `배송지, 입금자명, 세금계산서·현금영수증 요청은 마이페이지 → 주문 내역에서 입력·수정하실 수 있습니다: ${siteUrl()}/mypage/orders`
        : "배송지가 바뀌었거나, 입금자명이 다르거나, 세금계산서·현금영수증이 필요하시면 이 메일에 회신으로 알려 주세요. (세금계산서: 사업자등록번호·이메일)",
    );
  } else if (kind === "shipped") {
    const pickup = order.deliveryMethod === "pickup";
    subject = pickup ? `[TWO&ART] 제작 완료 · 방문 수령 안내 ${order.orderNumber}` : `[TWO&ART] 출고 안내 ${order.orderNumber}`;
    lines.push(pickup ? "주문하신 제품의 제작이 끝났습니다. 방문하셔서 수령해 주세요." : "주문하신 제품을 발송했습니다.", "", `주문 번호: ${order.orderNumber}`, ...items.map((t) => `작업: ${t}`));
    if (pickup) {
      const contact = await loadSiteSettings();
      if (contact.address) lines.push(`수령 장소: ${contact.address}`);
      if (contact.businessHours) lines.push(`수령 가능 시간: ${contact.businessHours}`);
    } else {
      lines.push(`배송지: ${formatAddress(order)}`, `받는 분: ${order.recipientName ?? "-"}`);
      if (order.trackingNumber) lines.push("", `택배사: ${COURIER.name}`, `송장번호: ${order.trackingNumber}`, `배송 조회: ${COURIER.trackingUrl(order.trackingNumber)}`);
      else lines.push("", "송장번호는 확인되는 대로 안내해 드리겠습니다.");
    }
    lines.push("", "이용해 주셔서 감사합니다. 받아 보신 뒤 문제가 있으면 바로 알려 주세요.");
  } else {
    subject = `[TWO&ART] 입금 확인 ${order.orderNumber}`;
    lines.push(
      "입금이 확인되었습니다. 감사합니다. 순서대로 제작을 진행하겠습니다.",
      "",
      `주문 번호: ${order.orderNumber}`,
      `입금액: ${formatKRW(order.paidAmount)}`,
      `입금일: ${formatDay(order.paidAt)}`,
      `납기 예정일: ${formatDay(order.dueDate)}`,
    );
    if (order.receiptType !== "none") lines.push("", `요청하신 ${RECEIPT_TYPE_LABELS[order.receiptType]}은(는) 발행 후 안내해 드리겠습니다.`);
    if (member) lines.push("", `진행 상황은 마이페이지에서 확인하실 수 있습니다: ${siteUrl()}/mypage/orders`);
  }

  const to = await sendCustomerMail(customerEmail(order.customer.email, order.customer.user?.email), subject, lines);
  await logActivity(getDb(), actor, {
    action: "order.email",
    targetType: "order",
    targetId: id,
    summary: `${order.orderNumber}: ${ORDER_EMAIL_LABELS[kind]} 메일 발송 → ${to}`,
  });
  return { to };
}

/** 주문 안내 메일을 받을 고객 주소 (관리자 화면 표시용) */
export function orderRecipient(order: { customer: { email: string; user?: { email: string } | null } }): string | null {
  return customerEmail(order.customer.email, order.customer.user?.email);
}

// ---- 받는 방법 · 배송지 ----

/** 출고·취소 전까지만 고객이 배송지를 바꿀 수 있다 */
const SHIPPING_LOCKED: OrderStatus[] = ["shipped", "cancelled"];

/** 배송지 저장 (관리자). 송장번호 포함 */
export async function updateOrderShipping(actor: Actor, id: string, input: ShippingInput & { trackingNumber?: string | null }) {
  requireAdmin(actor);
  const data = { ...parseShipping(input, { complete: true }), trackingNumber: input.deliveryMethod === "pickup" ? null : optionalText(input.trackingNumber, 50) };
  return getDb().$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id } });
    if (!current) throw new NotFoundError();
    const updated = await tx.order.update({ where: { id }, data });
    const changes: string[] = [];
    if (data.deliveryMethod !== current.deliveryMethod) changes.push(`받는 방법 ${DELIVERY_METHOD_LABELS[data.deliveryMethod]}`);
    if (formatAddress(data) !== formatAddress(current) || data.recipientName !== current.recipientName || data.recipientPhone !== current.recipientPhone) changes.push("배송지 수정");
    if (data.deliveryMemo !== current.deliveryMemo) changes.push("배송 메모 수정");
    if (data.trackingNumber !== current.trackingNumber) changes.push(`송장번호 ${data.trackingNumber ?? "삭제"}`);
    if (changes.length) {
      await logActivity(tx, actor, { action: "order.shipping", targetType: "order", targetId: id, summary: `${current.orderNumber}: ${changes.join(", ")}` });
    }
    return updated;
  });
}

/** 고객이 배송지 입력·수정 (본인 주문, 출고·취소 전) */
export async function submitMyShipping(actor: Actor, id: string, input: ShippingInput) {
  const user = requireUser(actor);
  const order = await getDb().order.findFirst({ where: { id, customer: { userId: user.userId } } });
  if (!order) throw new NotFoundError();
  if (SHIPPING_LOCKED.includes(order.orderStatus)) throw new ValidationError("출고되었거나 취소된 주문은 배송지를 바꿀 수 없습니다. 고객센터로 문의해 주세요.");
  const data = parseShipping(input, { complete: true });
  return getDb().$transaction(async (tx) => {
    const updated = await tx.order.update({ where: { id }, data });
    await logActivity(tx, actor, {
      action: "order.shipping_info",
      targetType: "order",
      targetId: id,
      summary: `${order.orderNumber}: 고객이 ${data.deliveryMethod === "pickup" ? "방문 수령으로 변경" : "배송지 입력"}`,
    });
    return updated;
  });
}

/** 고객이 배송지를 바꿀 수 있는 주문인지 */
export const canEditShipping = (order: { orderStatus: OrderStatus }) => !SHIPPING_LOCKED.includes(order.orderStatus);

/** 메일용 받는 방법·배송지 문장 */
export function shippingLines(o: Parameters<typeof hasShippingAddress>[0] & { postalCode: string | null; addressDetail: string | null; deliveryMemo: string | null }, pickupAddress: string | null): string[] {
  if (o.deliveryMethod === "pickup") return [`받는 방법: 방문 수령${pickupAddress ? ` (${pickupAddress})` : ""}`];
  if (!hasShippingAddress(o)) return ["받는 방법: 택배 — 배송지를 아직 받지 못했습니다. 받는 분 이름·연락처·주소를 알려 주세요."];
  return [`받는 방법: 택배`, `배송지: ${formatAddress(o)}`, `받는 분: ${o.recipientName} · ${o.recipientPhone}`, ...(o.deliveryMemo ? [`배송 메모: ${o.deliveryMemo}`] : [])];
}

// ---- 택배 접수용 엑셀 (로젠택배 일괄 접수) ----

/** 엑셀 열 — 로젠택배 프로그램의 '엑셀 일괄 접수'에서 열을 맞춰 불러온다 */
export const SHIPPING_EXPORT_COLUMNS = [
  { header: "주문번호", width: 12 },
  { header: "받는 분", width: 12 },
  { header: "전화번호", width: 15 },
  { header: "휴대폰", width: 15 },
  { header: "우편번호", width: 9 },
  { header: "주소", width: 45 },
  { header: "상세주소", width: 25 },
  { header: "품목", width: 24 },
  { header: "수량(박스)", width: 9 },
  { header: "운임구분", width: 9 },
  { header: "배송메모", width: 25 },
  { header: "업체명", width: 16 },
] as const;

/**
 * 택배 접수 대상 주문 (관리자).
 * - 택배 주문만, 출고·취소 제외 (status 를 고르면 그 상태만)
 * - 배송지가 다 채워진 주문은 rows, 아직 없는 주문은 missing 으로 따로 알려준다
 */
export async function listShippingExport(actor: Actor, opts: { status?: OrderStatus; payment?: PaymentFilter } = {}) {
  requireAdmin(actor);
  const orders = await getDb().order.findMany({
    where: {
      deliveryMethod: "parcel",
      orderStatus: opts.status ?? { notIn: ["shipped", "cancelled"] },
      ...paymentWhere(opts.payment),
    },
    orderBy: { createdAt: "asc" },
    include: { customer: { select: { companyName: true, contactName: true } }, items: { select: { clothingType: true, quantity: true } } },
  });
  const ready = orders.filter((o) => hasShippingAddress(o));
  const missing = orders.filter((o) => !hasShippingAddress(o)).map((o) => o.orderNumber);
  const rows = ready.map((o) => [
    o.orderNumber,
    o.recipientName ?? "",
    o.recipientPhone ?? "",
    o.recipientPhone ?? "",
    o.postalCode ?? "",
    o.address ?? "",
    o.addressDetail ?? "",
    o.items.map((i) => `${i.clothingType} ${i.quantity.toLocaleString("ko-KR")}장`).join(", ") || "의류",
    "1",
    "선불",
    o.deliveryMemo ?? "",
    o.customer.companyName ?? o.customer.contactName,
  ]);
  return { rows, missing, orderIds: ready.map((o) => o.id) };
}

// ---- 송장번호 일괄 입력 (택배사 결과 파일) ----

/** 결과 파일 줄들을 주문에 연결한 미리보기 (관리자). 저장하지 않는다 */
export async function previewTrackingImport(actor: Actor, rows: string[][]): Promise<TrackingMatch[]> {
  requireAdmin(actor);
  const candidates = await getDb().order.findMany({
    where: { deliveryMethod: "parcel", orderStatus: { not: "cancelled" } },
    select: { id: true, orderNumber: true, recipientName: true, recipientPhone: true, trackingNumber: true },
  });
  return matchTracking(rows, candidates);
}

/**
 * 송장번호 일괄 저장 (관리자). markShipped 이면 출고 전 주문을 '출고 완료'로 바꾼다.
 * 주문마다 따로 저장 — 한 건이 실패해도 나머지는 진행하고 결과를 돌려준다.
 */
export async function applyTrackingNumbers(actor: Actor, items: { orderId: string; trackingNumber: string }[], opts: { markShipped: boolean }) {
  requireAdmin(actor);
  if (items.length > 500) throw new ValidationError("한 번에 500건까지 입력할 수 있습니다.");
  const results: { orderId: string; orderNumber: string | null; ok: boolean; shipped: boolean; error?: string }[] = [];
  for (const item of items) {
    const trackingNumber = optionalText(item.trackingNumber, 50)?.replace(/\s/g, "");
    try {
      if (!trackingNumber) throw new ValidationError("송장번호가 비어 있습니다.");
      const shipped = await getDb().$transaction(async (tx) => {
        const current = await tx.order.findUnique({ where: { id: item.orderId } });
        if (!current) throw new NotFoundError();
        if (current.deliveryMethod !== "parcel" || current.orderStatus === "cancelled") throw new ValidationError("택배 주문이 아니거나 취소된 주문입니다.");
        const ship = opts.markShipped && current.orderStatus !== "shipped";
        await tx.order.update({
          where: { id: current.id },
          data: {
            trackingNumber,
            ...(ship
              ? {
                  orderStatus: "shipped" as const,
                  completedAt: new Date(),
                  statusLogs: { create: { previousStatus: current.orderStatus, newStatus: "shipped" as const, changedById: actor?.userId ?? null, memo: `송장 일괄 입력 ${trackingNumber}` } },
                }
              : {}),
          },
        });
        await logActivity(tx, actor, {
          action: "order.tracking_import",
          targetType: "order",
          targetId: current.id,
          summary: `${current.orderNumber}: 송장번호 ${trackingNumber} (일괄 입력)${ship ? `, 상태 ${ORDER_STATUS_LABELS[current.orderStatus]} → ${ORDER_STATUS_LABELS.shipped}` : ""}`,
        });
        return ship;
      });
      results.push({ orderId: item.orderId, orderNumber: null, ok: true, shipped });
    } catch (e) {
      if (!(e instanceof ValidationError || e instanceof NotFoundError)) throw e;
      results.push({ orderId: item.orderId, orderNumber: null, ok: false, shipped: false, error: e instanceof NotFoundError ? "주문을 찾을 수 없습니다." : e.message });
    }
  }
  // 화면 표시용 주문번호
  const numbers = new Map((await getDb().order.findMany({ where: { id: { in: items.map((i) => i.orderId) } }, select: { id: true, orderNumber: true } })).map((o) => [o.id, o.orderNumber]));
  return results.map((r) => ({ ...r, orderNumber: numbers.get(r.orderId) ?? null }));
}

// ---- 사이즈별 수량 (작업 항목) ----

/**
 * 작업 항목의 사이즈별 수량 수정 (관리자). 사이즈를 적으면 수량은 그 합계, 비우면 quantity 로 직접.
 * 주문 총 수량을 다시 계산하고, 금액(소계)은 그대로 두고 단가만 다시 나눈다. 출고·취소된 주문은 바꿀 수 없다.
 */
export async function updateOrderItemSizes(actor: Actor, itemId: string, input: { sizeQuantities: unknown; quantity?: number }) {
  requireAdmin(actor);
  const sizes = parseSizeQuantities(input.sizeQuantities);
  const quantity = requirePositiveInt(sizes ? sizeTotal(sizes) : input.quantity, "수량", 100_000);
  return getDb().$transaction(async (tx) => {
    const item = await tx.orderItem.findUnique({ where: { id: itemId }, include: { order: true } });
    if (!item) throw new NotFoundError();
    if (item.order.orderStatus === "shipped" || item.order.orderStatus === "cancelled") throw new ValidationError("출고되었거나 취소된 주문은 수량을 바꿀 수 없습니다.");
    const before = formatSizes(item.sizeQuantities) || `${item.quantity}장`;
    await tx.orderItem.update({
      where: { id: itemId },
      data: { sizeQuantities: sizes ?? Prisma.DbNull, quantity, unitPrice: Math.round(item.subtotal / quantity) },
    });
    const total = await tx.orderItem.aggregate({ where: { orderId: item.orderId }, _sum: { quantity: true } });
    const order = await tx.order.update({ where: { id: item.orderId }, data: { totalQuantity: total._sum.quantity ?? quantity } });
    await logActivity(tx, actor, {
      action: "order.sizes",
      targetType: "order",
      targetId: item.orderId,
      summary: `${item.order.orderNumber}: 수량 ${before} → ${sizes ? formatSizes(sizes) : `${quantity}장`} (총 ${quantity}장)`,
    });
    return order;
  });
}
