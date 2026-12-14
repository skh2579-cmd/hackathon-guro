import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, Info, ListSkeleton, MypageTitle, StatusBadge } from "@/components/mypage/ui";
import { PRINT_SIDE_LABELS, QUOTE_STATUS_LABELS } from "@/constants/statuses";
import { requireLogin } from "@/lib/auth/guard";
import { getDb } from "@/lib/prisma";
import { formatDate, formatDay, formatKRW } from "@/lib/utils/format";
import { formatSizes } from "@/lib/sizes";

export const metadata: Metadata = { title: "견적 요청 내역" };

async function Content() {
  const actor = await requireLogin("/mypage/quotes");
  // 본인 견적만 (user_id 일치)
  const quotes = await getDb().quoteRequest.findMany({
    where: { userId: actor.userId },
    orderBy: { createdAt: "desc" },
    include: { design: { select: { designNumber: true } }, order: { select: { orderNumber: true } }, _count: { select: { attachments: true } } },
  });
  if (quotes.length === 0) return <EmptyState text="견적 요청 내역이 없습니다." href="/quote" cta="견적 문의하기" />;
  return (
    <ul className="flex flex-col gap-4">
      {quotes.map((q) => (
        <li key={q.id} className="rounded-[1.5rem] border border-primary/10 bg-secondary p-5 md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-primary">{q.quoteNumber}</span>
              <span className="text-xs text-sub">{formatDate(q.createdAt)}</span>
            </div>
            <StatusBadge tone={q.status === "rejected" ? "muted" : q.status === "converted" || q.status === "approved" ? "default" : "accent"}>{QUOTE_STATUS_LABELS[q.status]}</StatusBadge>
          </div>
          <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Info label="의류 종류">{q.clothingType}</Info>
            <Info label="수량">{q.quantity.toLocaleString()}장</Info>
            <Info label="사이즈">{formatSizes(q.sizeQuantities) || "미정"}</Info>
            <Info label="인쇄">{q.printingMethod} · {PRINT_SIDE_LABELS[q.printSide]}</Info>
            <Info label="희망 납기">{formatDay(q.desiredDueDate)}</Info>
            <Info label="견적 금액">{formatKRW(q.quotedAmount)}</Info>
            <Info label="디자인">{q.design?.designNumber ?? "-"}</Info>
            <Info label="첨부 파일">{q._count.attachments}개</Info>
            <Info label="주문">{q.order?.orderNumber ?? "-"}</Info>
          </dl>
          {q.customerNote && (
            <div className="mt-5 border-t border-primary/10 pt-4">
              <p className="mb-1.5 text-xs text-sub">안내 사항</p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-primary">{q.customerNote}</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function QuotesPage() {
  return (
    <>
      <MypageTitle title="견적 요청 내역" description="견적 금액은 담당자 확인 후 안내되며, 승인 후 주문 확정 단계를 거쳐 제작이 시작됩니다." />
      <Suspense fallback={<ListSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
