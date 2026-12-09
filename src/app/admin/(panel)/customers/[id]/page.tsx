import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomerAdminForm, LinkCustomerForm } from "@/components/admin/forms";
import { InquiryStatusBadge, OrderStatusBadge, QuoteStatusBadge } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, Detail, Panel, RowLink, StatCard } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatDate, formatKRW } from "@/lib/utils/format";
import { getCustomer } from "@/services/customers";

export const metadata: Metadata = { title: "고객 상세" };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireAdminPage(`/admin/customers/${id}`);
  const c = await getCustomer(actor, id);
  return (
    <>
      <AdminTitle title={`${c.companyName ? `${c.companyName} · ` : ""}${c.contactName}`} back={{ href: "/admin/customers", label: "고객 목록" }} description={`고객 ID ${c.id}`} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="주문 횟수" value={`${c.stats.orderCount}회`} />
        <StatCard label="누적 주문 수량" value={`${c.stats.totalQuantity.toLocaleString()}장`} />
        <StatCard label="누적 주문 금액" value={formatKRW(c.stats.totalAmount)} />
        <StatCard label="최초 문의일" value={<span className="text-lg">{c.stats.firstInquiryAt ? formatDate(c.stats.firstInquiryAt) : "-"}</span>} />
        <StatCard label="최근 주문일" value={<span className="text-lg">{c.stats.lastOrderAt ? formatDate(c.stats.lastOrderAt) : "-"}</span>} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex flex-col gap-6">
          <Panel title={`견적 내역 (${c.quoteRequests.length})`}>
            {c.quoteRequests.length === 0 ? <p className="text-sm text-sub">없음</p> : (
              <ul className="divide-y divide-line">
                {c.quoteRequests.map((q) => (
                  <li key={q.id} className="flex items-center justify-between py-2 text-sm">
                    <span><RowLink href={`/admin/quotes/${q.id}`}>{q.quoteNumber}</RowLink> <span className="text-xs text-sub">{q.clothingType} {q.quantity}장 · {formatDate(q.createdAt)}</span></span>
                    <QuoteStatusBadge status={q.status} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title={`주문 내역 (${c.orders.length})`}>
            {c.orders.length === 0 ? <p className="text-sm text-sub">없음</p> : (
              <ul className="divide-y divide-line">
                {c.orders.map((o) => (
                  <li key={o.id} className="flex items-center justify-between py-2 text-sm">
                    <span><RowLink href={`/admin/orders/${o.id}`}>{o.orderNumber}</RowLink> <span className="text-xs text-sub">{o.totalQuantity}장 · {formatKRW(o.totalAmount)} · {formatDate(o.createdAt)}</span></span>
                    <OrderStatusBadge status={o.orderStatus} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title={`문의 내역 (${c.inquiries.length})`}>
            {c.inquiries.length === 0 ? <p className="text-sm text-sub">없음</p> : (
              <ul className="divide-y divide-line">
                {c.inquiries.map((i) => (
                  <li key={i.id} className="flex items-center justify-between py-2 text-sm">
                    <span><RowLink href={`/admin/inquiries/${i.id}`}>{i.subject}</RowLink> <span className="text-xs text-sub">{formatDate(i.createdAt)}</span></span>
                    <InquiryStatusBadge status={i.status} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="계정">
            <Detail items={[["구분", c.user ? "회원" : "비회원"], ["가입 이메일", c.user?.email ?? "-"], ["가입일", c.user ? formatDate(c.user.createdAt) : "-"], ["고객 등록일", formatDate(c.createdAt)]]} />
            {!c.user && (
              <div className="mt-5 border-t border-line pt-4">
                <LinkCustomerForm id={c.id} />
              </div>
            )}
          </Panel>
          <Panel title="고객 정보 수정">
            <CustomerAdminForm id={c.id} initial={{ companyName: c.companyName ?? "", contactName: c.contactName, phone: c.phone, email: c.email, memo: c.memo ?? "" }} />
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function AdminCustomerDetailPage({ params }: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
