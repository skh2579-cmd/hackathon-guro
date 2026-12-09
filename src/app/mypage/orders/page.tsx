import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, Info, ListSkeleton, MypageTitle, StatusBadge } from "@/components/mypage/ui";
import { ORDER_STATUS_LABELS, PRINT_SIDE_LABELS } from "@/constants/statuses";
import { requireLogin } from "@/lib/auth/guard";
import { getStorage } from "@/lib/storage";
import { formatDate, formatDay, formatKRW } from "@/lib/utils/format";
import { listMyOrders } from "@/services/orders";
import { getDb } from "@/lib/prisma";

export const metadata: Metadata = { title: "주문 내역" };

async function Content() {
  const actor = await requireLogin("/mypage/orders");
  const orders = await listMyOrders(actor); // 본인 고객 레코드의 주문만 (spec §8.3)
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
                  <Info label="수량">{item.quantity.toLocaleString()}장</Info>
                  <Info label="인쇄">{item.printingMethod} · {PRINT_SIDE_LABELS[item.printSide]}</Info>
                  <Info label="디자인">{preview?.number ?? "-"}</Info>
                </dl>
              </div>
            );
          })}
          <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-primary/10 pt-4 md:grid-cols-4">
            <Info label="주문 금액">{formatKRW(o.totalAmount)}</Info>
            <Info label="납기 예정일">{formatDay(o.dueDate)}</Info>
          </dl>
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
