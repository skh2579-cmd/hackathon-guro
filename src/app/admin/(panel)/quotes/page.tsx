import type { Metadata } from "next";
import { Suspense } from "react";
import { QuoteStatusBadge, toOptions } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, FilterTabs, Pagination, RowLink, SearchBox, Table, Td, toSearch } from "@/components/admin/ui";
import { PRINT_SIDE_LABELS, QUOTE_STATUS_LABELS } from "@/constants/statuses";
import type { QuoteStatus } from "@/generated/prisma/enums";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatDateTime, formatDay, formatKRW } from "@/lib/utils/format";
import { parsePage } from "@/lib/utils/pagination";
import { listAllQuotes } from "@/services/quotes";

export const metadata: Metadata = { title: "견적 관리" };
const BASE = "/admin/quotes";

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const actor = await requireAdminPage(BASE);
  const sp = toSearch(await searchParams);
  const status = sp.status && sp.status in QUOTE_STATUS_LABELS ? (sp.status as QuoteStatus) : undefined;
  const result = await listAllQuotes(actor, { status, search: sp.q, page: parsePage(sp.page) });
  return (
    <>
      <FilterTabs basePath={BASE} current={status} options={toOptions(QUOTE_STATUS_LABELS)} search={sp} />
      <SearchBox basePath={BASE} value={sp.q} placeholder="견적번호, 고객명, 업체명, 연락처" hidden={{ status }} />
      <Table head={["견적번호", "접수일", "고객", "의류 · 수량", "인쇄", "희망 납기", "디자인/첨부", "견적 금액", "상태"]} empty={result.items.length === 0}>
        {result.items.map((q) => (
          <tr key={q.id}>
            <Td><RowLink href={`${BASE}/${q.id}`}>{q.quoteNumber}</RowLink></Td>
            <Td className="whitespace-nowrap text-sub">{formatDateTime(q.createdAt)}</Td>
            <Td>
              {q.customer.companyName && <span className="block text-xs text-sub">{q.customer.companyName}</span>}
              {q.customer.contactName}
              {!q.userId && <span className="ml-1 text-xs text-sub">(비회원)</span>}
            </Td>
            <Td>{q.clothingType} · {q.quantity.toLocaleString()}장</Td>
            <Td className="whitespace-nowrap">{q.printingMethod} · {PRINT_SIDE_LABELS[q.printSide]}</Td>
            <Td className="whitespace-nowrap">{formatDay(q.desiredDueDate)}</Td>
            <Td className="text-xs">{q.design?.designNumber ?? "-"} / {q._count.attachments}개</Td>
            <Td className="whitespace-nowrap">{formatKRW(q.quotedAmount)}</Td>
            <Td><QuoteStatusBadge status={q.status} /></Td>
          </tr>
        ))}
      </Table>
      <Pagination basePath={BASE} page={result.page} pageCount={result.pageCount} total={result.total} search={sp} />
    </>
  );
}

export default function AdminQuotesPage({ searchParams }: PageProps<"/admin/quotes">) {
  return (
    <>
      <AdminTitle title="견적 관리" description="견적 금액 입력, 상담 메모, 상태 변경, 주문 전환" />
      <Suspense fallback={<AdminSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
