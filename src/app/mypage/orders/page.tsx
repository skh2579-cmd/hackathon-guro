import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, Info, ListSkeleton, MypageTitle, StatusBadge } from "@/components/mypage/ui";
import { PaymentInfoForm } from "@/components/mypage/PaymentInfoForm";
import { ShippingInfoForm } from "@/components/mypage/ShippingInfoForm";
import { formatAddress, hasShippingAddress, toShippingValue } from "@/lib/validations/shipping";
import { formatSizes } from "@/lib/sizes";
import { getSiteSettings } from "@/services/cached";
import { BANK_ACCOUNT, COURIER } from "@/constants/business";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, PRINT_SIDE_LABELS, RECEIPT_TYPE_LABELS } from "@/constants/statuses";
import { requireLogin } from "@/lib/auth/guard";
import { getStorage } from "@/lib/storage";
import { formatDate, formatDay, formatKRW } from "@/lib/utils/format";
import { canEditShipping, isPaymentOverdue, listMyOrders, paymentDueDate } from "@/services/orders";
import { getDb } from "@/lib/prisma";

export const metadata: Metadata = { title: "주문 내역" };

async function Content() {
  const actor = await requireLogin("/mypage/orders");
  const [orders, settings] = await Promise.all([listMyOrders(actor), getSiteSettings()]); // 본인 고객 레코드의 주문만 (spec §8.3)
  if (orders.length === 0) return <EmptyState text="주문 내역이 없습니다. 견적이 확정되면 이곳에 주문이 표시됩니다." />;

  // 디자인 미리보기 (본인 디자인만, 서명 URL)
  const designIds = [...new Set(orders.flatMap((o) => o.items.map((i) => i.designId)).filter((v): v is string => !!v))];
  const designs = designIds.length
    ? await getDb().design.findMany({ where: { id: { in: designIds }, userId: actor.userId }, select: { id: true, designNumber: true, frontPreviewPath: true } })
    : [];
  const previews = new Map(
    await Promise.all(designs.map(async (d) => [d.id, { number: d.designNumber, url: d.frontPreviewPath ? await getStorage().createSignedUrl(d.frontPreviewPath, 600).catch(() => null) : null }] as const)),
  );

  return (
    <ul className="flex flex-col gap-4">
      {orders.map((o) => (
        <li key={o.id} className="rounded-[1.5rem] border border-primary/10 bg-secondary p-5 md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-primary">{o.orderNumber}</span>
              <span className="text-xs text-sub">주문일 {formatDate(o.confirmedAt ?? o.createdAt)}</span>
            </div>
            <StatusBadge tone={o.orderStatus === "cancelled" ? "muted" : o.orderStatus === "shipped" ? "default" : "accent"}>{ORDER_STATUS_LABELS[o.orderStatus]}</StatusBadge>
          </div>
          {o.items.map((item) => {
            const preview = item.designId ? previews.get(item.designId) : undefined;
            return (
              <div key={item.id} className="flex gap-4 border-t border-primary/10 pt-4">
                {preview?.url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview.url} alt={`${preview.number} 미리보기`} className="h-24 w-20 shrink-0 bg-background object-cover" />
                )}
                <dl className="grid flex-1 grid-cols-2 gap-4 md:grid-cols-4">
                  <Info label="의류 종류">{item.clothingType}</Info>
                  <Info label="수량">
                    {item.quantity.toLocaleString()}장
                    {formatSizes(item.sizeQuantities) && <span className="block text-xs text-sub">{formatSizes(item.sizeQuantities)}</span>}
                  </Info>
                  <Info label="인쇄">{item.printingMethod} · {PRINT_SIDE_LABELS[item.printSide]}</Info>
                  <Info label="디자인">{preview?.number ?? "-"}</Info>
                </dl>
              </div>
            );
          })}
          <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-primary/10 pt-4 md:grid-cols-4">
            <Info label="주문 금액">{formatKRW(o.totalAmount)}</Info>
            <Info label="납기 예정일">{formatDay(o.dueDate)}</Info>
            <Info label="결제">
              <StatusBadge tone={o.paymentStatus === "pending" ? "accent" : o.paymentStatus === "refunded" ? "muted" : "default"}>{PAYMENT_STATUS_LABELS[o.paymentStatus]}</StatusBadge>
            </Info>
            {o.paymentStatus !== "pending" && <Info label="입금일">{formatDay(o.paidAt)}</Info>}
            {o.receiptType !== "none" && (
              <Info label="증빙">
                {RECEIPT_TYPE_LABELS[o.receiptType]} · {o.receiptIssuedAt ? "발행 완료" : "발행 전"}
              </Info>
            )}
          </dl>
          <div className="mt-4 flex flex-col gap-3 border-t border-primary/10 pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xs text-sub">받는 방법</p>
              {o.trackingNumber && (
                <a href={COURIER.trackingUrl(o.trackingNumber)} target="_blank" rel="noreferrer" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                  배송 조회 ({COURIER.name} {o.trackingNumber}) ↗
                </a>
              )}
            </div>
            {o.deliveryMethod === "pickup" ? (
              <p className="text-sm text-primary">방문 수령{settings.address ? ` · ${settings.address}` : ""}</p>
            ) : hasShippingAddress(o) ? (
              <p className="text-sm text-primary">
                택배 · {o.recipientName} · {o.recipientPhone}
                <span className="block text-sub">{formatAddress(o)}</span>
              </p>
            ) : (
              <p className="text-sm text-red-700">배송지가 아직 없습니다. 아래에서 입력해 주세요.</p>
            )}
            {canEditShipping(o) && (
              <details className="rounded-[1.25rem] bg-background p-5" open={o.deliveryMethod === "parcel" && !hasShippingAddress(o)}>
                <summary className="cursor-pointer text-sm font-semibold text-primary">{hasShippingAddress(o) ? "배송지 변경" : "배송지 입력"}</summary>
                <div className="mt-4">
                  <ShippingInfoForm orderId={o.id} initial={toShippingValue(o)} pickupAddress={settings.address} />
                </div>
              </details>
            )}
          </div>
          {o.paymentStatus === "pending" && o.orderStatus !== "cancelled" && (
            <div className="mt-4 flex flex-col gap-4 rounded-[1.25rem] bg-background p-5">
              <div className="flex flex-col gap-1.5 text-sm">
                <p className="font-semibold text-primary">입금 안내</p>
                <p className="text-primary">
                  {BANK_ACCOUNT.bank} <span className="font-semibold">{BANK_ACCOUNT.number}</span> (예금주 {BANK_ACCOUNT.holder})
                </p>
                <p className="text-primary">
                  입금하실 금액 <span className="font-semibold">{formatKRW(o.totalAmount)}</span> · 입금 기한 {formatDay(paymentDueDate(o))}
                  {isPaymentOverdue(o) && <span className="text-red-700"> (기한이 지났습니다. 고객센터로 문의해 주세요)</span>}
                </p>
                <p className="text-xs text-sub">{BANK_ACCOUNT.note} 입금이 확인되면 제작을 시작합니다.</p>
              </div>
              <PaymentInfoForm orderId={o.id} initial={o} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function OrdersPage() {
  return (
    <>
      <MypageTitle title="주문 내역" />
      <Suspense fallback={<ListSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
