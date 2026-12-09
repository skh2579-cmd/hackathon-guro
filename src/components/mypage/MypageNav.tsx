"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { authClient } from "@/lib/auth/client";

const ITEMS = [
  { href: "/mypage", label: "요약" },
  { href: "/mypage/profile", label: "내 정보" },
  { href: "/mypage/quotes", label: "견적 요청 내역" },
  { href: "/mypage/orders", label: "주문 내역" },
  { href: "/mypage/designs", label: "디자인 저장 내역" },
  { href: "/mypage/inquiries", label: "고객 문의 내역" },
];

export function MypageNav() {
  const pathname = usePathname();
  const router = useRouter();
  const listRef = useRef<HTMLUListElement>(null);
  // 모바일 가로 탭: 현재 메뉴가 보이도록 스크롤
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>("[aria-current=page]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);
  return (
    <nav aria-label="마이페이지 메뉴" className="flex flex-col gap-6">
      <ul ref={listRef} className="-mx-5 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0 [&::-webkit-scrollbar]:hidden">
        {ITEMS.map((item) => {
          const active = item.href === "/mypage" ? pathname === "/mypage" : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`block whitespace-nowrap rounded-full px-4 py-2.5 text-sm transition-colors lg:px-0 lg:py-2 ${active ? "bg-primary text-secondary lg:bg-transparent lg:font-semibold lg:text-primary" : "text-sub hover:text-primary"}`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={async () => {
          await authClient.signOut();
          router.push("/");
            router.refresh();
        }}
        className="hidden self-start text-sm text-sub underline-offset-4 hover:text-primary hover:underline lg:block"
      >
        로그아웃
      </button>
    </nav>
  );
}
