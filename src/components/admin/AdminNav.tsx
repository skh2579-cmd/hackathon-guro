"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

// spec §9.2 관리자 메뉴
const ITEMS = [
  { href: "/admin", label: "DASHBOARD" },
  { href: "/admin/customers", label: "CUSTOMERS" },
  { href: "/admin/inquiries", label: "INQUIRIES" },
  { href: "/admin/quotes", label: "QUOTES" },
  { href: "/admin/orders", label: "ORDERS" },
  { href: "/admin/designs", label: "DESIGNS" },
  { href: "/admin/portfolio", label: "PORTFOLIO" },
  { href: "/admin/settings", label: "SETTINGS" },
];

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <nav aria-label="관리자 메뉴" className="flex flex-col gap-6">
      <ul className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0 [&::-webkit-scrollbar]:hidden">
        {ITEMS.map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`block whitespace-nowrap px-3 py-2 text-xs font-medium tracking-[0.15em] transition-colors ${active ? "bg-secondary text-primary" : "text-secondary/60 hover:text-secondary"}`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-row gap-4 text-xs lg:flex-col lg:gap-2">
        <Link href="/" className="text-secondary/50 hover:text-secondary">홈페이지 보기 ↗</Link>
        <button
          type="button"
          onClick={async () => {
            await authClient.signOut();
            router.push("/admin/login");
            router.refresh();
          }}
          className="self-start text-secondary/50 hover:text-secondary"
        >
          로그아웃
        </button>
      </div>
    </nav>
  );
}
