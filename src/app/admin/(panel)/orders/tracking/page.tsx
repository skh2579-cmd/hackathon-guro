import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackingImport } from "@/components/admin/TrackingImport";
import { AdminSkeleton, AdminTitle, Panel } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/guard";
import { isMailConfigured } from "@/lib/mail";

export const metadata: Metadata = { title: "송장번호 일괄 입력" };

async function Content() {
  await requireAdminPage("/admin/orders/tracking");
  return (
    <Panel title="택배사 결과 파일 올리기">
      <TrackingImport mailReady={isMailConfigured()} />
    </Panel>
  );
}

export default function TrackingImportPage() {
  return (
    <>
      <AdminTitle
        title="송장번호 일괄 입력"
        back={{ href: "/admin/orders", label: "주문 목록" }}
        description="로젠택배 등에서 송장이 나온 결과 파일을 올리면 주문마다 송장번호를 넣고, 출고 완료와 출고 안내 메일까지 한 번에 처리합니다."
      />
      <Suspense fallback={<AdminSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
