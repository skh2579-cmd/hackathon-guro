import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrderStatusBadge, PaymentStatusBadge, toOptions } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, FilterTabs, Pagination, RowLink, SearchBox, Table, Td, toSearch } from "@/components/admin/ui";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, PRINT_SIDE_LABELS } from "@/constants/statuses";
import type { OrderStatus } from "@/generated/prisma/enums";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatDate, formatDay, formatKRW } from "@/lib/utils/format";
import { parsePage } from "@/lib/utils/pagination";
import { isPaymentOverdue, listAllOrders, listShippingExport, type PaymentFilter } from "@/services/orders";
import { hasShippingAddress } from "@/lib/validations/shipping";

export const metadata: Metadata = { title: "주문 관리" };
const BASE = "/admin/orders";

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const actor = await requireAdminPage(BASE);
  const sp = toSearch(await searchParams);
  const status = sp.status && sp.status in ORDER_STATUS_LABELS ? (sp.status as OrderStatus) : undefined;
  const payment = sp.payment && (sp.payment in PAYMENT_STATUS_LABELS || sp.payment === "overdue") ? (sp.payment as PaymentFilter) : undefined;
  const [result, ship] = await Promise.all([listAllOrders(actor, { status, payment, search: sp.q, page: parsePage(sp.page) }), listShippingExport(actor, { status, payment })]);
  const exportQuery = new URLSearchParams();
  if (status) exportQuery.set("status", status);
  if (payment) exportQuery.set("payment", payment);
  const exportHref = `/api/admin/shipping-export${exportQuery.size ? `?${exportQuery}` : ""}`;
  return (
    <>
      <FilterTabs basePath={BASE} current={status} options={toOptions(ORDER_STATUS_LABELS)} search={sp} />
      <FilterTabs basePath={BASE} current={payment} param="payment" allLabel="결제 전체" options={[...toOptions(PAYMENT_STATUS_LABELS), { value: "overdue", label: "입금 기한 지남" }]} search={sp} />
      <SearchBox basePath={BASE} value={sp.q} placeholder="주문번호, 고객명, 업체명" hidden={{ status, payment }} />
      <div className="mb-4 flex flex-wrap items-center gap-3 border border-line bg-secondary px-4 py-3 text-sm">
        <span className="text-primary">
          택배 접수 엑셀 <span className="text-sub">— {status ? `${ORDER_STATUS_LABELS[status]} 상태` : "출고·취소 전"}{payment ? " · 위 결제 조건" : ""}의 택배 주문</span>{" "}
          <strong>{ship.rows.length}건</strong>
        </span>
        {ship.missing.length > 0 && <span className="text-xs text-red-700">배송지 없는 {ship.missing.length}건 제외 ({ship.missing.slice(0, 5).join(", ")}{ship.missing.length > 5 ? " 외" : ""})</span>}
        <span className="ml-auto flex items-center gap-2">
          {ship.rows.length > 0 ? (
            <a href={exportHref} className="inline-flex h-9 items-center bg-primary px-4 text-xs font-medium text-secondary hover:opacity-80">
              엑셀 내려받기
            </a>
          ) : (
            <span className="text-xs text-sub">내려받을 주문이 없습니다</span>
          )}
          <Link href="/admin/orders/tracking" className="inline-flex h-9 items-center border border-primary px-4 text-xs font-medium text-primary hover:bg-primary hover:text-secondary">
            송장번호 일괄 입력
          </Link>
        </span>
      </div>
      <Table head={["주문번호", "주문일", "고객", "작업", "수량", "주문 금액", "결제", "납기일", "상태"]} empty={result.items.length === 0}>
        {result.items.map((o) => (
          <tr key={o.id}>
            <Td><RowLink href={`${BASE}/${o.id}`}>{o.orderNumber}</RowLink></Td>
            <Td className="whitespace-nowrap text-sub">{formatDate(o.confirmedAt ?? o.createdAt)}</Td>
            <Td>
              {o.customer.companyName && <span className="block text-xs text-sub">{o.customer.companyName}</span>}
              {o.customer.contactName}
            </Td>
            <Td className="text-xs">{o.items.map((i) => `${i.clothingType} · ${PRINT_SIDE_LABELS[i.printSide]}`).join(", ")}</Td>
            <Td className="whitespace-nowrap">{o.totalQuantity.toLocaleString()}장</Td>
            <Td className="whitespace-nowrap">{formatKRW(o.totalAmount)}</Td>
            <Td className="whitespace-nowrap"><PaymentStatusBadge status={o.paymentStatus} overdue={isPaymentOverdue(o)} /></Td>
            <Td className="whitespace-nowrap">{formatDay(o.dueDate)}</Td>
            <Td>
              <OrderStatusBadge status={o.orderStatus} />
              {!hasShippingAddress(o) && o.orderStatus !== "cancelled" && <span className="mt-1 block whitespace-nowrap text-xs text-red-700">배송지 없음</span>}
            </Td>
          </tr>
        ))}
      </Table>
      <Pagination basePath={BASE} page={result.page} pageCount={result.pageCount} total={result.total} search={sp} />
    </>
  );
}

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <AdminTitle title="주문 관리" description="주문 진행 상태 변경과 이력 관리 (견적에서 전환된 주문)" />
      <Suspense fallback={<AdminSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
