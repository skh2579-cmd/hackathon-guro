import type { Metadata } from "next";
import { Suspense } from "react";
import { InquiryStatusBadge, toOptions } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, FilterTabs, Pagination, RowLink, SearchBox, Table, Td, toSearch } from "@/components/admin/ui";
import { INQUIRY_STATUS_LABELS } from "@/constants/statuses";
import type { InquiryStatus } from "@/generated/prisma/enums";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatDateTime } from "@/lib/utils/format";
import { parsePage } from "@/lib/utils/pagination";
import { listAllInquiries } from "@/services/inquiries";

export const metadata: Metadata = { title: "문의 관리" };
const BASE = "/admin/inquiries";

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const actor = await requireAdminPage(BASE);
  const sp = toSearch(await searchParams);
  const status = sp.status && sp.status in INQUIRY_STATUS_LABELS ? (sp.status as InquiryStatus) : undefined;
  const result = await listAllInquiries(actor, { status, search: sp.q, page: parsePage(sp.page) });
  return (
    <>
      <FilterTabs basePath={BASE} current={status} options={toOptions(INQUIRY_STATUS_LABELS)} search={sp} />
      <SearchBox basePath={BASE} value={sp.q} placeholder="제목, 고객명, 업체명" hidden={{ status }} />
      <Table head={["등록일", "유형", "제목", "고객", "담당자", "상태"]} empty={result.items.length === 0}>
        {result.items.map((i) => (
          <tr key={i.id}>
            <Td className="whitespace-nowrap text-sub">{formatDateTime(i.createdAt)}</Td>
            <Td className="whitespace-nowrap">{i.inquiryType}</Td>
            <Td><RowLink href={`${BASE}/${i.id}`}>{i.subject}</RowLink></Td>
            <Td>
              {i.customer?.companyName && <span className="block text-xs text-sub">{i.customer.companyName}</span>}
              {i.customer?.contactName ?? "-"}
              {!i.userId && <span className="ml-1 text-xs text-sub">(비회원)</span>}
            </Td>
            <Td className="text-sub">{i.assignedTo?.name ?? "-"}</Td>
            <Td><InquiryStatusBadge status={i.status} /></Td>
          </tr>
        ))}
      </Table>
      <Pagination basePath={BASE} page={result.page} pageCount={result.pageCount} total={result.total} search={sp} />
    </>
  );
}

export default function AdminInquiriesPage({ searchParams }: PageProps<"/admin/inquiries">) {
  return (
    <>
      <AdminTitle title="문의 관리" />
      <Suspense fallback={<AdminSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
