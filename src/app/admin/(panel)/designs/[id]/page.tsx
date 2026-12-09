import type { Metadata } from "next";
import { Suspense } from "react";
import { DesignPreviews } from "@/components/admin/DesignPreviews";
import { ApproveDesignButton, FileButton } from "@/components/admin/forms";
import { DesignStatusBadge, OrderStatusBadge, QuoteStatusBadge } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, Detail, Panel, RowLink } from "@/components/admin/ui";
import { SHIRT_COLORS, SHIRT_TYPES, type ShirtType } from "@/constants/design-studio";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatBytes, formatDateTime } from "@/lib/utils/format";
import { getDesignForAdmin } from "@/services/designs";

export const metadata: Metadata = { title: "디자인 상세" };

const ASSET_LABEL: Record<string, string> = { original: "고객 원본", front_preview: "앞면 미리보기", back_preview: "뒷면 미리보기", final: "최종", attachment: "첨부" };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireAdminPage(`/admin/designs/${id}`);
  const d = await getDesignForAdmin(actor, id);
  const json = { design_id: d.designNumber, shirt_type: d.shirtType, shirt_color: d.shirtColor, canvas_version: d.canvasVersion, front: d.frontDesignJson, back: d.backDesignJson };
  const orders = [...new Map(d.orderItems.map((i) => [i.order.id, i.order])).values()];
  return (
    <>
      <AdminTitle title={d.designNumber} back={{ href: "/admin/designs", label: "디자인 목록" }} description={<span className="flex items-center gap-2">수정 {formatDateTime(d.updatedAt)} <DesignStatusBadge status={d.status} /></span>} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex flex-col gap-6">
          <Panel title="앞면 · 뒷면 미리보기">
            <DesignPreviews frontPath={d.frontPreviewPath} backPath={d.backPreviewPath} />
            <p className="mt-3 text-xs text-sub">미리보기는 실제 인쇄 결과와 다를 수 있습니다. 해상도·인쇄 크기·색상은 원본으로 확인하세요 (spec §6.10).</p>
          </Panel>
          <Panel title="디자인 JSON">
            <pre className="max-h-96 overflow-auto bg-background p-4 text-xs leading-relaxed">{JSON.stringify(json, null, 2)}</pre>
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="정보">
            <Detail
              items={[
                ["고객", d.customer ? <RowLink key="c" href={`/admin/customers/${d.customer.id}`}>{d.customer.contactName}</RowLink> : (d.user?.name ?? "-")],
                ["회원", d.user?.email ?? "-"],
                ["의류", SHIRT_TYPES[d.shirtType as ShirtType]?.label ?? d.shirtType],
                ["색상", SHIRT_COLORS.find((c) => c.id === d.shirtColor)?.label ?? d.shirtColor],
              ]}
            />
          </Panel>
          <Panel title="파일">
            <div className="flex flex-col gap-1.5">
              {d.assets.map((a) => (
                <FileButton key={a.id} assetId={a.id} label={`${ASSET_LABEL[a.assetType] ?? a.assetType} · ${a.originalFilename} (${formatBytes(a.fileSize)})`} />
              ))}
            </div>
          </Panel>
          <Panel title="연결된 견적 · 주문">
            <ul className="flex flex-col gap-2 text-sm">
              {d.quoteRequests.map((q) => (
                <li key={q.id} className="flex items-center gap-2">견적 <RowLink href={`/admin/quotes/${q.id}`}>{q.quoteNumber}</RowLink> <QuoteStatusBadge status={q.status} /></li>
              ))}
              {orders.map((o) => (
                <li key={o.id} className="flex items-center gap-2">주문 <RowLink href={`/admin/orders/${o.id}`}>{o.orderNumber}</RowLink> <OrderStatusBadge status={o.orderStatus} /></li>
              ))}
              {d.quoteRequests.length === 0 && orders.length === 0 && <li className="text-sub">연결 없음</li>}
            </ul>
          </Panel>
          <Panel title="최종 승인">
            {d.status === "approved" ? <p className="text-sm text-primary">최종 승인된 디자인입니다. 고객은 수정할 수 없습니다.</p> : <ApproveDesignButton id={d.id} />}
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function AdminDesignDetailPage({ params }: PageProps<"/admin/designs/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
