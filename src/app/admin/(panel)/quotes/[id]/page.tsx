import type { Metadata } from "next";
import { Suspense } from "react";
import { ConvertOrderForm, FileButton, QuoteAdminForm } from "@/components/admin/forms";
import { DesignPreviews } from "@/components/admin/DesignPreviews";
import { OrderStatusBadge, QuoteStatusBadge } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, Detail, Panel, RowLink } from "@/components/admin/ui";
import { PRINT_SIDE_LABELS } from "@/constants/statuses";
import { formatAddress } from "@/lib/validations/shipping";
import { formatSizes } from "@/lib/sizes";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatBytes, formatDateTime, formatDay } from "@/lib/utils/format";
import { listActivity } from "@/services/activity";
import { getQuoteForAdmin, quoteRecipient } from "@/services/quotes";
import { ActivityList } from "@/components/admin/ActivityList";

export const metadata: Metadata = { title: "견적 상세" };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireAdminPage(`/admin/quotes/${id}`);
  const q = await getQuoteForAdmin(actor, id);
  const logs = await listActivity(actor, { targetType: "quote", targetId: id, take: 20 });
  const originals = q.design?.assets.filter((a) => a.assetType === "original") ?? [];
  return (
    <>
      <AdminTitle title={q.quoteNumber} back={{ href: "/admin/quotes", label: "견적 목록" }} description={<span className="flex items-center gap-2">접수 {formatDateTime(q.createdAt)} <QuoteStatusBadge status={q.status} /></span>}
        action={
          <a href={`/admin/print/quote/${q.id}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center border border-primary px-4 text-sm font-medium text-primary hover:bg-primary hover:text-secondary">
            견적서 보기 · PDF
          </a>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex flex-col gap-6">
          <Panel title="견적 요청 내용">
            <Detail
              items={[
                ["의류 종류", q.clothingType],
                ["수량", `${q.quantity.toLocaleString()}장`],
                ["사이즈", formatSizes(q.sizeQuantities) || "미정"],
                ["인쇄 방식", q.printingMethod],
                ["인쇄 면", PRINT_SIDE_LABELS[q.printSide]],
                ["인쇄 크기", q.printSize ?? "-"],
                ["희망 납기", formatDay(q.desiredDueDate)],
                [
                  "받는 방법",
                  q.deliveryMethod === "pickup"
                    ? "방문 수령"
                    : q.address
                      ? `택배 · ${q.recipientName ?? "-"} · ${q.recipientPhone ?? "-"} · ${formatAddress(q)}${q.deliveryMemo ? ` · 메모: ${q.deliveryMemo}` : ""}`
                      : "택배 (배송지 미입력 — 주문 후 받기)",
                ],
                ["요청사항", <span key="c" className="whitespace-pre-line">{q.requestContent ?? "-"}</span>],
                ["개인정보 동의", formatDateTime(q.privacyConsentAt)],
              ]}
            />
          </Panel>
          <Panel title="디자인 · 첨부 파일">
            {q.design ? (
              <div className="flex flex-col gap-4">
                <p className="text-sm">
                  연결 디자인 <RowLink href={`/admin/designs/${q.design.id}`}>{q.design.designNumber}</RowLink>
                </p>
                <DesignPreviews frontPath={q.design.frontPreviewPath} backPath={q.design.backPreviewPath} />
                {originals.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <p className="text-xs text-sub">고객 원본 이미지</p>
                    {originals.map((a) => (
                      <FileButton key={a.id} assetId={a.id} label={`${a.originalFilename} (${formatBytes(a.fileSize)})`} />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-sub">연결된 디자인이 없습니다.</p>
            )}
            <div className="mt-5 flex flex-col gap-1.5 border-t border-line pt-4">
              <p className="text-xs text-sub">첨부 파일 {q.attachments.length}개</p>
              {q.attachments.map((a) => (
                <FileButton key={a.id} assetId={a.id} label={`${a.originalFilename} (${formatBytes(a.fileSize)})`} />
              ))}
            </div>
          </Panel>
          <Panel title="작업 이력">
            <ActivityList logs={logs} />
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title="고객 정보">
            <Detail
              items={[
                ["업체명", q.customer.companyName ?? "-"],
                ["담당자", <RowLink key="n" href={`/admin/customers/${q.customer.id}`}>{q.customer.contactName}</RowLink>],
                ["연락처", q.customer.phone],
                ["이메일", q.customer.email],
                ["회원", q.user ? q.user.email : "비회원"],
              ]}
            />
          </Panel>
          <Panel title="견적 처리">
            <QuoteAdminForm
              id={q.id}
              status={q.status}
              quotedAmount={q.quotedAmount}
              adminMemo={q.adminMemo}
              customerNote={q.customerNote}
              recipient={quoteRecipient(q)}
              locked={q.status === "converted"}
            />
          </Panel>
          <Panel title="주문 전환">
            {q.order ? (
              <p className="flex items-center gap-2 text-sm">
                주문 <RowLink href={`/admin/orders/${q.order.id}`}>{q.order.orderNumber}</RowLink> <OrderStatusBadge status={q.order.orderStatus} />
              </p>
            ) : (
              <ConvertOrderForm key={`${q.status}-${q.quotedAmount ?? ""}`} id={q.id} quotedAmount={q.quotedAmount} desiredDueDate={q.desiredDueDate} approved={q.status === "approved"} recipient={quoteRecipient(q)} />
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function AdminQuoteDetailPage({ params }: PageProps<"/admin/quotes/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
