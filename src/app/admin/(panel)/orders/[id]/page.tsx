import type { Metadata } from "next";
import { Suspense } from "react";
import { DesignPreviews } from "@/components/admin/DesignPreviews";
import { OrderInfoForm, OrderItemSizeForm, OrderPaymentForm, OrderShippingForm, OrderStatusForm } from "@/components/admin/forms";
import { formatSizes, readSizeQuantities } from "@/lib/sizes";
import { COURIER } from "@/constants/business";
import { formatAddress, hasShippingAddress, toShippingValue } from "@/lib/validations/shipping";
import { getSiteSettings } from "@/services/cached";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, Detail, Panel, RowLink } from "@/components/admin/ui";
import { SHIRT_COLORS } from "@/constants/design-studio";
import { DELIVERY_METHOD_LABELS, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PRINT_SIDE_LABELS, RECEIPT_TYPE_LABELS } from "@/constants/statuses";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatDateTime, formatDay, formatKRW } from "@/lib/utils/format";
import { getOrderForAdmin, isPaymentOverdue, orderRecipient, paymentDueDate } from "@/services/orders";

export const metadata: Metadata = { title: "주문 상세" };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireAdminPage(`/admin/orders/${id}`);
  const [o, settings] = await Promise.all([getOrderForAdmin(actor, id), getSiteSettings()]);
  return (
    <>
      <AdminTitle title={o.orderNumber} back={{ href: "/admin/orders", label: "주문 목록" }} description={<span className="flex items-center gap-2">주문 확정 {o.confirmedAt ? formatDateTime(o.confirmedAt) : "-"} <OrderStatusBadge status={o.orderStatus} /></span>}
        action={
          <a href={`/admin/print/order/${o.id}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center border border-primary px-4 text-sm font-medium text-primary hover:bg-primary hover:text-secondary">
            거래명세서 보기 · PDF
          </a>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex flex-col gap-6">
          <Panel title="주문 정보">
            <Detail
              items={[
                ["고객 ID", <RowLink key="c" href={`/admin/customers/${o.customer.id}`}>{o.customer.companyName ? `${o.customer.companyName} · ` : ""}{o.customer.contactName}</RowLink>],
                ["연락처", `${o.customer.phone} · ${o.customer.email}`],
                ["견적 ID", o.quote ? <RowLink key="q" href={`/admin/quotes/${o.quote.id}`}>{o.quote.quoteNumber}</RowLink> : "-"],
                ["총 수량", `${o.totalQuantity.toLocaleString()}장`],
                ["주문 금액", formatKRW(o.totalAmount)],
                [
                  "결제",
                  <span key="p" className="flex flex-wrap items-center gap-2">
                    <PaymentStatusBadge status={o.paymentStatus} overdue={isPaymentOverdue(o)} />
                    <span className="text-sub">
                      {PAYMENT_METHOD_LABELS[o.paymentMethod]}
                      {o.paymentStatus === "pending" ? ` · 입금 기한 ${formatDay(paymentDueDate(o))}` : ` · ${formatKRW(o.paidAmount)} · ${formatDay(o.paidAt)}`}
                      {o.depositorName ? ` · 입금자 ${o.depositorName}` : ""}
                    </span>
                  </span>,
                ],
                ["증빙", o.receiptType === "none" ? "-" : `${RECEIPT_TYPE_LABELS[o.receiptType]} · ${o.receiptInfo ?? ""} · ${o.receiptIssuedAt ? `발행 완료 ${formatDay(o.receiptIssuedAt)}` : "발행 전"}`],
                ["납기일", formatDay(o.dueDate)],
                [
                  "받는 방법",
                  o.deliveryMethod === "pickup" ? (
                    "방문 수령"
                  ) : hasShippingAddress(o) ? (
                    <span key="s" className="flex flex-col">
                      <span>
                        {DELIVERY_METHOD_LABELS[o.deliveryMethod]} · {o.recipientName} · {o.recipientPhone}
                      </span>
                      <span className="text-sub">{formatAddress(o)}</span>
                      {o.deliveryMemo && <span className="text-sub">메모: {o.deliveryMemo}</span>}
                    </span>
                  ) : (
                    <span key="s" className="text-red-700">택배 · 배송지 미입력</span>
                  ),
                ],
                [
                  "송장번호",
                  o.trackingNumber ? (
                    <a key="t" href={COURIER.trackingUrl(o.trackingNumber)} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                      {COURIER.name} {o.trackingNumber} ↗
                    </a>
                  ) : (
                    "-"
                  ),
                ],
                ["출고 완료일", o.completedAt ? formatDateTime(o.completedAt) : "-"],
              ]}
            />
          </Panel>
          {o.items.map((item) => (
            <Panel key={item.id} title="작업 항목">
              <div className="flex flex-col gap-4 md:flex-row">
                {item.design && <DesignPreviews frontPath={item.design.frontPreviewPath} backPath={null} />}
                <Detail
                  items={[
                    ["의류 종류", item.clothingType],
                    ["색상", item.shirtColor ? (SHIRT_COLORS.find((c) => c.id === item.shirtColor)?.label ?? item.shirtColor) : "-"],
                    ["인쇄", `${item.printingMethod} · ${PRINT_SIDE_LABELS[item.printSide]}`],
                    ["수량", `${item.quantity.toLocaleString()}장`],
                    ["사이즈", formatSizes(item.sizeQuantities) || "미정"],
                    ["단가 · 소계", `${formatKRW(item.unitPrice)} · ${formatKRW(item.subtotal)}`],
                    ["디자인 ID", item.design ? <RowLink key="d" href={`/admin/designs/${item.design.id}`}>{item.design.designNumber}</RowLink> : "-"],
                  ]}
                />
              </div>
              <OrderItemSizeForm
                key={`${item.quantity}-${formatSizes(item.sizeQuantities)}`}
                itemId={item.id}
                sizes={readSizeQuantities(item.sizeQuantities)}
                quantity={item.quantity}
                locked={o.orderStatus === "shipped" || o.orderStatus === "cancelled"}
              />
            </Panel>
          ))}
          <Panel title="상태 변경 이력">
            <ol className="flex flex-col gap-2.5">
              {o.statusLogs.map((l) => (
                <li key={l.id} className="flex flex-col gap-0.5 border-l-2 border-line pl-3 text-sm">
                  <span className="text-primary">
                    {l.previousStatus ? ORDER_STATUS_LABELS[l.previousStatus] : "생성"} → <strong>{ORDER_STATUS_LABELS[l.newStatus]}</strong>
                    {l.memo && <span className="text-sub"> · {l.memo}</span>}
                  </span>
                  <span className="text-xs text-sub">
                    {formatDateTime(l.createdAt)} · {l.changedBy?.name ?? "알 수 없음"}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="받는 방법 · 배송지">
            <OrderShippingForm
              key={`${o.updatedAt.getTime()}`}
              id={o.id}
              value={toShippingValue(o)}
              trackingNumber={o.trackingNumber}
              pickupAddress={settings.address}
            />
          </Panel>
          <Panel title="결제 · 증빙">
            <OrderPaymentForm
              key={`${o.paymentStatus}-${o.paidAmount ?? ""}-${o.receiptType}-${o.depositorName ?? ""}-${o.receiptIssuedAt ? 1 : 0}`}
              id={o.id}
              totalAmount={o.totalAmount}
              value={o}
              recipient={orderRecipient(o)}
              orderStatus={o.orderStatus}
            />
          </Panel>
          <Panel title="진행 상태 변경">
            <OrderStatusForm key={o.orderStatus} id={o.id} status={o.orderStatus} recipient={orderRecipient(o)} pickup={o.deliveryMethod === "pickup"} trackingNumber={o.trackingNumber} />
          </Panel>
          <Panel title="납기 · 메모">
            <OrderInfoForm id={o.id} dueDate={o.dueDate} adminMemo={o.adminMemo} />
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function AdminOrderDetailPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
