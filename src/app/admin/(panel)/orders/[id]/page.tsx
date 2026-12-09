import type { Metadata } from "next";
import { Suspense } from "react";
import { DesignPreviews } from "@/components/admin/DesignPreviews";
import { OrderInfoForm, OrderStatusForm } from "@/components/admin/forms";
import { OrderStatusBadge } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, Detail, Panel, RowLink } from "@/components/admin/ui";
import { SHIRT_COLORS } from "@/constants/design-studio";
import { ORDER_STATUS_LABELS, PRINT_SIDE_LABELS } from "@/constants/statuses";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatDateTime, formatDay, formatKRW } from "@/lib/utils/format";
import { getOrderForAdmin } from "@/services/orders";

export const metadata: Metadata = { title: "주문 상세" };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireAdminPage(`/admin/orders/${id}`);
  const o = await getOrderForAdmin(actor, id);
  return (
    <>
      <AdminTitle title={o.orderNumber} back={{ href: "/admin/orders", label: "주문 목록" }} description={<span className="flex items-center gap-2">주문 확정 {o.confirmedAt ? formatDateTime(o.confirmedAt) : "-"} <OrderStatusBadge status={o.orderStatus} /></span>} />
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
                ["납기일", formatDay(o.dueDate)],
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
                    ["단가 · 소계", `${formatKRW(item.unitPrice)} · ${formatKRW(item.subtotal)}`],
                    ["디자인 ID", item.design ? <RowLink key="d" href={`/admin/designs/${item.design.id}`}>{item.design.designNumber}</RowLink> : "-"],
                  ]}
                />
              </div>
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
          <Panel title="진행 상태 변경">
            <OrderStatusForm id={o.id} status={o.orderStatus} />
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
