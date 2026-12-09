import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSkeleton, AdminTitle, Badge, Pagination, RowLink, SearchBox, Table, Td, toSearch } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatDate, formatKRW } from "@/lib/utils/format";
import { parsePage } from "@/lib/utils/pagination";
import { listCustomers } from "@/services/customers";

export const metadata: Metadata = { title: "고객 관리" };
const BASE = "/admin/customers";

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const actor = await requireAdminPage(BASE);
  const sp = toSearch(await searchParams);
  const result = await listCustomers(actor, { search: sp.q, page: parsePage(sp.page) });
  return (
    <>
      <SearchBox basePath={BASE} value={sp.q} placeholder="업체명, 고객명, 이메일, 전화번호" />
      <Table head={["고객", "연락처", "구분", "등록일", "최초 문의", "최근 주문", "주문", "누적 수량", "누적 금액"]} empty={result.items.length === 0}>
        {result.items.map((c) => (
          <tr key={c.id}>
            <Td>
              {c.companyName && <span className="block text-xs text-sub">{c.companyName}</span>}
              <RowLink href={`${BASE}/${c.id}`}>{c.contactName}</RowLink>
            </Td>
            <Td className="text-xs">{c.phone}<br />{c.email}</Td>
            <Td>{c.user ? <Badge>회원</Badge> : <Badge tone="muted">비회원</Badge>}</Td>
            <Td className="whitespace-nowrap text-sub">{formatDate(c.createdAt)}</Td>
            <Td className="whitespace-nowrap text-sub">{c.stats.firstInquiryAt ? formatDate(c.stats.firstInquiryAt) : "-"}</Td>
            <Td className="whitespace-nowrap text-sub">{c.stats.lastOrderAt ? formatDate(c.stats.lastOrderAt) : "-"}</Td>
            <Td>{c.stats.orderCount}회</Td>
            <Td className="whitespace-nowrap">{c.stats.totalQuantity.toLocaleString()}장</Td>
            <Td className="whitespace-nowrap">{formatKRW(c.stats.totalAmount)}</Td>
          </tr>
        ))}
      </Table>
      <Pagination basePath={BASE} page={result.page} pageCount={result.pageCount} total={result.total} search={sp} />
    </>
  );
}

export default function AdminCustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <>
      <AdminTitle title="고객 관리" description="견적·문의를 접수한 고객 (회원·비회원). 누적 수량·금액은 취소 주문 제외" />
      <Suspense fallback={<AdminSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
