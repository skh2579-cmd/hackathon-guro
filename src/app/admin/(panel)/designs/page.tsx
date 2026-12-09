import type { Metadata } from "next";
import { Suspense } from "react";
import { DesignStatusBadge, toOptions } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, FilterTabs, Pagination, RowLink, SearchBox, Table, Td, toSearch } from "@/components/admin/ui";
import { SHIRT_COLORS } from "@/constants/design-studio";
import { DESIGN_STATUS_LABELS } from "@/constants/statuses";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatDateTime } from "@/lib/utils/format";
import { parsePage } from "@/lib/utils/pagination";
import { listAllDesigns } from "@/services/designs";
import type { SideDesign } from "@/types/design";

export const metadata: Metadata = { title: "디자인 관리" };
const BASE = "/admin/designs";

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const actor = await requireAdminPage(BASE);
  const sp = toSearch(await searchParams);
  const status = sp.status && sp.status in DESIGN_STATUS_LABELS ? (sp.status as "draft" | "submitted" | "approved") : undefined;
  const result = await listAllDesigns(actor, { status, search: sp.q, page: parsePage(sp.page) });
  return (
    <>
      <FilterTabs basePath={BASE} current={status} options={toOptions(DESIGN_STATUS_LABELS)} search={sp} />
      <SearchBox basePath={BASE} value={sp.q} placeholder="디자인 번호, 고객 이름·이메일" hidden={{ status }} />
      <Table head={["디자인 번호", "고객", "티셔츠", "이미지 (앞/뒤)", "견적·주문 연결", "수정일", "상태"]} empty={result.items.length === 0}>
        {result.items.map((d) => (
          <tr key={d.id}>
            <Td><RowLink href={`${BASE}/${d.id}`}>{d.designNumber}</RowLink></Td>
            <Td>{d.user?.name ?? "-"}<span className="block text-xs text-sub">{d.user?.email}</span></Td>
            <Td>{SHIRT_COLORS.find((c) => c.id === d.shirtColor)?.label ?? d.shirtColor}</Td>
            <Td>{(d.frontDesignJson as SideDesign).images.length} / {(d.backDesignJson as SideDesign).images.length}</Td>
            <Td className="text-xs">견적 {d._count.quoteRequests} · 주문 {d._count.orderItems}</Td>
            <Td className="whitespace-nowrap text-sub">{formatDateTime(d.updatedAt)}</Td>
            <Td><DesignStatusBadge status={d.status} /></Td>
          </tr>
        ))}
      </Table>
      <Pagination basePath={BASE} page={result.page} pageCount={result.pageCount} total={result.total} search={sp} />
    </>
  );
}

export default function AdminDesignsPage({ searchParams }: PageProps<"/admin/designs">) {
  return (
    <>
      <AdminTitle title="디자인 관리" description="DESIGN STUDIO 에서 회원이 저장한 디자인" />
      <Suspense fallback={<AdminSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
