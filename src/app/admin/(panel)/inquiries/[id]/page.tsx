import type { Metadata } from "next";
import { Suspense } from "react";
import { InquiryAdminForm } from "@/components/admin/forms";
import { InquiryStatusBadge } from "@/components/admin/status";
import { AdminSkeleton, AdminTitle, Detail, Panel, RowLink } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/guard";
import { formatDateTime } from "@/lib/utils/format";
import { getInquiryForAdmin } from "@/services/inquiries";

export const metadata: Metadata = { title: "문의 상세" };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireAdminPage(`/admin/inquiries/${id}`);
  const i = await getInquiryForAdmin(actor, id);
  return (
    <>
      <AdminTitle title={i.subject} back={{ href: "/admin/inquiries", label: "문의 목록" }} description={<span className="flex items-center gap-2">{i.inquiryType} · {formatDateTime(i.createdAt)} <InquiryStatusBadge status={i.status} /></span>} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex flex-col gap-6">
          <Panel title="문의 내용">
            <p className="text-sm leading-relaxed whitespace-pre-line text-primary">{i.content}</p>
          </Panel>
          <Panel title="고객 정보">
            {i.customer ? (
              <Detail
                items={[
                  ["업체명", i.customer.companyName ?? "-"],
                  ["담당자", <RowLink key="c" href={`/admin/customers/${i.customer.id}`}>{i.customer.contactName}</RowLink>],
                  ["연락처", i.customer.phone],
                  ["이메일", i.customer.email],
                  ["회원", i.user?.email ?? "비회원"],
                ]}
              />
            ) : (
              <p className="text-sm text-sub">고객 정보가 없습니다.</p>
            )}
          </Panel>
        </div>
        <Panel title="처리">
          <p className="mb-4 text-xs text-sub">처리 담당자: {i.assignedTo?.name ?? "미지정"}</p>
          <InquiryAdminForm id={i.id} status={i.status} adminMemo={i.adminMemo} />
        </Panel>
      </div>
    </>
  );
}

export default function AdminInquiryDetailPage({ params }: PageProps<"/admin/inquiries/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
