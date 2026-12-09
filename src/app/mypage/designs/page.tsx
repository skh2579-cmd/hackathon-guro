import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeleteDesignButton } from "@/components/mypage/DeleteDesignButton";
import { EmptyState, ListSkeleton, MypageTitle, StatusBadge } from "@/components/mypage/ui";
import { SHIRT_COLORS } from "@/constants/design-studio";
import { DESIGN_STATUS_LABELS } from "@/constants/statuses";
import { requireLogin } from "@/lib/auth/guard";
import { getStorage } from "@/lib/storage";
import { formatDateTime } from "@/lib/utils/format";
import { listMyDesigns } from "@/services/designs";
import type { SideDesign } from "@/types/design";

export const metadata: Metadata = { title: "디자인 저장 내역" };

async function Content() {
  const actor = await requireLogin("/mypage/designs");
  const designs = await listMyDesigns(actor);
  if (designs.length === 0) return <EmptyState text="저장한 디자인이 없습니다." href="/design-studio" cta="디자인 시작하기" />;
  const storage = getStorage();
  const items = await Promise.all(
    designs.map(async (d) => ({
      ...d,
      front: d.frontPreviewPath ? await storage.createSignedUrl(d.frontPreviewPath, 600).catch(() => null) : null,
      back: d.backPreviewPath ? await storage.createSignedUrl(d.backPreviewPath, 600).catch(() => null) : null,
      count: (d.frontDesignJson as SideDesign).images.length + (d.backDesignJson as SideDesign).images.length,
    })),
  );
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((d) => (
        <li key={d.id} className="flex flex-col overflow-hidden rounded-[1.5rem] border border-primary/10 bg-secondary">
          <div className="grid grid-cols-2 gap-px bg-line">
            {[d.front, d.back].map((url, i) => (
              <div key={i} className="aspect-[6/7] bg-background">
                {url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt={i === 0 ? "앞면 미리보기" : "뒷면 미리보기"} className="h-full w-full object-cover" />
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-1 flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-primary">{d.designNumber}</span>
              <StatusBadge tone={d.status === "draft" ? "muted" : "accent"}>{DESIGN_STATUS_LABELS[d.status]}</StatusBadge>
            </div>
            <p className="text-xs text-sub">
              {SHIRT_COLORS.find((c) => c.id === d.shirtColor)?.label ?? d.shirtColor} 티셔츠 · 이미지 {d.count}개 · {formatDateTime(d.updatedAt)}
            </p>
            <div className="mt-auto flex items-center gap-2 pt-2">
              <Link href={`/design-studio?design=${d.id}`} className="rounded-full inline-flex h-9 items-center border border-primary px-3 text-xs text-primary hover:bg-primary hover:text-secondary">
                편집기에서 열기
              </Link>
              <Link href={`/quote?design=${d.id}`} className="rounded-full inline-flex h-9 items-center bg-primary px-3 text-xs text-secondary hover:opacity-80">
                견적 문의
              </Link>
              <span className="ml-auto">{d.status === "draft" && <DeleteDesignButton id={d.id} />}</span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function DesignsPage() {
  return (
    <>
      <MypageTitle title="디자인 저장 내역" description="DESIGN STUDIO에서 내 계정에 저장한 디자인입니다. 견적에 연결된 디자인은 삭제할 수 없습니다." />
      <Suspense fallback={<ListSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
