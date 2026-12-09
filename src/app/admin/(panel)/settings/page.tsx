import type { Metadata } from "next";
import { Suspense } from "react";
import { ActivityList } from "@/components/admin/ActivityList";
import { CleanupButton, SettingsForm } from "@/components/admin/forms";
import { AdminSkeleton, AdminTitle, Panel } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/guard";
import { listActivity } from "@/services/activity";
import { loadSiteSettings } from "@/services/settings";

export const metadata: Metadata = { title: "설정" };

async function Content() {
  const actor = await requireAdminPage("/admin/settings");
  const [settings, logs] = await Promise.all([loadSiteSettings(), listActivity(actor, { take: 30 })]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="flex flex-col gap-6">
        <Panel title="회사 연락처 · 상담 채널 (spec §10.11)">
          <SettingsForm initial={settings} />
        </Panel>
        <Panel title="파일 정리">
          <p className="mb-4 text-sm text-sub">고객이 업로드했지만 견적·디자인에 연결하지 않은 파일(업로드 후 24시간 경과)을 저장소에서 삭제합니다.</p>
          <CleanupButton />
        </Panel>
      </div>
      <Panel title="최근 관리자 작업 이력">
        <ActivityList logs={logs} />
      </Panel>
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <>
      <AdminTitle title="설정" />
      <Suspense fallback={<AdminSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
