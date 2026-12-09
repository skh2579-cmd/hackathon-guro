import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, ListSkeleton, MypageTitle, StatusBadge } from "@/components/mypage/ui";
import { INQUIRY_STATUS_LABELS } from "@/constants/statuses";
import { requireLogin } from "@/lib/auth/guard";
import { formatDateTime } from "@/lib/utils/format";
import { listMyInquiries } from "@/services/inquiries";

export const metadata: Metadata = { title: "고객 문의 내역" };

async function Content() {
  const actor = await requireLogin("/mypage/inquiries");
  const inquiries = await listMyInquiries(actor);
  if (inquiries.length === 0) return <EmptyState text="문의 내역이 없습니다." href="/contact" cta="문의하기" />;
  return (
    <ul className="flex flex-col gap-3">
      {inquiries.map((i) => (
        <li key={i.id} className="rounded-[1.5rem] border border-primary/10 bg-secondary">
          <details className="group">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-5">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-xs text-accent">{i.inquiryType}</span>
                <span className="truncate font-medium text-primary">{i.subject}</span>
                <span className="text-xs text-sub">{formatDateTime(i.createdAt)}</span>
              </div>
              <StatusBadge tone={i.status === "new" || i.status === "checking" ? "accent" : "default"}>{INQUIRY_STATUS_LABELS[i.status]}</StatusBadge>
            </summary>
            <p className="whitespace-pre-line border-t border-primary/10 px-5 py-4 text-sm leading-relaxed text-sub">{i.content}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}

export default function InquiriesPage() {
  return (
    <>
      <MypageTitle
        title="고객 문의 내역"
        action={
          <Link href="/contact" className="rounded-full inline-flex h-11 items-center self-start border border-primary px-5 text-sm text-primary hover:bg-primary hover:text-secondary">
            새 문의하기
          </Link>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
