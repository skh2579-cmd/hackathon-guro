import type { Metadata } from "next";
import { Suspense } from "react";
import { PortfolioManager } from "@/components/admin/PortfolioManager";
import { AdminSkeleton, AdminTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/guard";
import { isStorageAvailable } from "@/lib/storage";
import { listAllPortfolio } from "@/services/portfolio";

export const metadata: Metadata = { title: "포트폴리오 관리" };

async function Content() {
  const actor = await requireAdminPage("/admin/portfolio");
  const items = await listAllPortfolio(actor);
  return (
    <PortfolioManager
      uploadsEnabled={isStorageAvailable()}
      items={items.map((p) => ({ id: p.id, title: p.title, description: p.description, category: p.category, imagePath: p.imagePath, isVisible: p.isVisible, isSample: p.isSample, displayOrder: p.displayOrder }))}
    />
  );
}

export default function AdminPortfolioPage() {
  return (
    <>
      <AdminTitle title="포트폴리오 관리" description="저장하면 홈페이지 PORTFOLIO 와 HOME 에 바로 반영됩니다." />
      <Suspense fallback={<AdminSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
