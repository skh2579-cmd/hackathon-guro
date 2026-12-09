import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton, MypageTitle } from "@/components/mypage/ui";
import { requireLogin } from "@/lib/auth/guard";
import { getDb } from "@/lib/prisma";

async function Summary() {
  const actor = await requireLogin("/mypage");
  const db = getDb();
  const [user, quotes, orders, designs, inquiries] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: actor.userId }, select: { name: true } }),
    db.quoteRequest.count({ where: { userId: actor.userId } }),
    db.order.count({ where: { customer: { userId: actor.userId } } }),
    db.design.count({ where: { userId: actor.userId } }),
    db.inquiry.count({ where: { userId: actor.userId } }),
  ]);
  const cards = [
    { href: "/mypage/quotes", label: "견적 요청", count: quotes },
    { href: "/mypage/orders", label: "주문", count: orders },
    { href: "/mypage/designs", label: "저장한 디자인", count: designs },
    { href: "/mypage/inquiries", label: "문의", count: inquiries },
  ];
  return (
    <>
      <MypageTitle title={`${user.name}님, 안녕하세요.`} description="견적·주문 진행 상황과 저장한 디자인을 확인할 수 있습니다." />
      <ul className="grid grid-cols-2 gap-px bg-line md:grid-cols-4">
        {cards.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="flex h-full flex-col gap-3 bg-secondary p-6 transition-colors hover:bg-background">
              <span className="text-sm text-sub">{c.label}</span>
              <span className="text-3xl font-semibold text-primary">{c.count}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/quote" className="rounded-full inline-flex h-12 items-center bg-primary px-6 text-sm font-medium text-secondary hover:opacity-80">견적 문의하기</Link>
        <Link href="/design-studio" className="rounded-full inline-flex h-12 items-center border border-primary px-6 text-sm font-medium text-primary hover:bg-primary hover:text-secondary">디자인 시작하기</Link>
      </div>
    </>
  );
}

export default function MypageHome() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Summary />
    </Suspense>
  );
}
