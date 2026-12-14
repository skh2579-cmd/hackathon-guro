import type { Metadata } from "next";
import { Suspense } from "react";
import { InquiryStatusBadge, QuoteStatusBadge } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, Panel, RowLink, StatCard } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatDateTime, formatKRW } from "@/lib/utils/format";
import { getDashboardStats } from "@/services/dashboard";

export const metadata: Metadata = { title: "대시보드" };

async function Content() {
  const actor = await requireAdminPage("/admin");
  const s = await getDashboardStats(actor);
  const month = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", timeZone: "Asia/Seoul" }).format(s.month.start);
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-medium tracking-[0.2em] text-sub">고객 · 견적 · 문의</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="전체 고객" value={s.customers} href="/admin/customers" />
          <StatCard label="신규 견적" value={s.newQuotes} href="/admin/quotes?status=received" tone={s.newQuotes ? "accent" : "default"} />
          <StatCard label="검토·상담 중 견적" value={s.consultingQuotes} href="/admin/quotes?status=consulting" />
          <StatCard label="신규 문의" value={s.newInquiries} href="/admin/inquiries?status=new" tone={s.newInquiries ? "accent" : "default"} />
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-medium tracking-[0.2em] text-sub">주문 진행</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <StatCard label="주문 확정" value={s.confirmedOrders} href="/admin/orders?status=confirmed" />
          <StatCard label="제작 대기" value={s.waitingOrders} href="/admin/orders?status=waiting" />
          <StatCard label="인쇄 작업 중" value={s.printingOrders} href="/admin/orders?status=printing" />
          <StatCard label="검수 완료" value={s.inspectedOrders} href="/admin/orders?status=inspected" />
          <StatCard label="출고 완료" value={s.shippedOrders} href="/admin/orders?status=shipped" />
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-medium tracking-[0.2em] text-sub">결제 (무통장 입금, 취소 제외)</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="입금 대기" value={s.unpaid.orders} href="/admin/orders?payment=pending" tone={s.unpaid.orders ? "accent" : "default"} />
          <StatCard label="입금 대기 금액" value={formatKRW(s.unpaid.amount)} href="/admin/orders?payment=pending" />
          <StatCard label="입금 기한 지남" value={s.overduePayments} href="/admin/orders?payment=overdue" tone={s.overduePayments ? "accent" : "default"} />
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-medium tracking-[0.2em] text-sub">주문 수량 · 매출 (취소 제외, 주문 확정 기준)</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label={`${month} 주문 수량`} value={`${s.month.quantity.toLocaleString()}장`} />
          <StatCard label={`${month} 매출`} value={formatKRW(s.month.amount)} />
          <StatCard label="전체 주문 수량" value={`${s.total.quantity.toLocaleString()}장`} />
          <StatCard label="전체 매출" value={formatKRW(s.total.amount)} />
        </div>
      </section>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[repeat(2,minmax(0,1fr))]">
        <Panel title="최근 견적" action={<RowLink href="/admin/quotes">전체 보기</RowLink>}>
          {s.recentQuotes.length === 0 ? (
            <p className="text-sm text-sub">견적이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-line">
              {s.recentQuotes.map((q) => (
                <li key={q.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="flex min-w-0 flex-col">
                    <RowLink href={`/admin/quotes/${q.id}`}>{q.quoteNumber}</RowLink>
                    <span className="truncate text-xs text-sub">
                      {q.customer.companyName ? `${q.customer.companyName} · ` : ""}
                      {q.customer.contactName} · {q.clothingType} {q.quantity}장 · {formatDateTime(q.createdAt)}
                    </span>
                  </span>
                  <QuoteStatusBadge status={q.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="최근 문의" action={<RowLink href="/admin/inquiries">전체 보기</RowLink>}>
          {s.recentInquiries.length === 0 ? (
            <p className="text-sm text-sub">문의가 없습니다.</p>
          ) : (
            <ul className="divide-y divide-line">
              {s.recentInquiries.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="flex min-w-0 flex-col">
                    <RowLink href={`/admin/inquiries/${i.id}`}>{i.subject}</RowLink>
                    <span className="truncate text-xs text-sub">
                      {i.inquiryType} · {i.customer?.contactName ?? "-"} · {formatDateTime(i.createdAt)}
                    </span>
                  </span>
                  <InquiryStatusBadge status={i.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <>
      <AdminTitle title="대시보드" description="모든 수치는 실제 데이터 기준이며, 데이터가 없으면 0으로 표시됩니다." />
      <Suspense fallback={<AdminSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
