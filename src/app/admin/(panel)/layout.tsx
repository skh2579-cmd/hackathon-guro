import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdminPage } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: { template: "%s | TWO&ART 관리자", default: "TWO&ART 관리자" },
  robots: { index: false, follow: false },
};

/** 관리자 확인을 통과해야 하위 화면을 그린다 (각 서비스 함수도 관리자 여부를 다시 검사) */
async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return <>{children}</>;
}

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background lg:flex-row">
      <aside className="flex shrink-0 flex-col gap-6 bg-primary px-4 py-5 text-secondary lg:sticky lg:top-0 lg:h-screen lg:w-56 lg:px-6 lg:py-8">
        <p className="text-sm font-bold tracking-[0.25em]">TWO&amp;ART<span className="ml-2 text-[10px] font-medium tracking-[0.2em] text-accent">ADMIN</span></p>
        {/* 상세 화면([id])에서는 경로가 요청 시점에 정해지므로 Suspense 필요 */}
        <Suspense fallback={<div className="h-8" />}>
          <AdminNav />
        </Suspense>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-8 md:px-8 lg:px-12 lg:py-10">
        <Suspense fallback={<p className="text-sm text-sub">불러오는 중…</p>}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </div>
  );
}
