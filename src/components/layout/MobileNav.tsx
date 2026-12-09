"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MAIN_NAV, QUOTE_CTA } from "@/constants/site";
import { MobileAccountLinks } from "./AccountLink";
import { isActivePath } from "./nav-utils";

export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // 메뉴가 열려 있는 동안 배경 스크롤 잠금 + ESC 로 닫기
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
        className="relative z-50 flex h-10 w-10 items-center justify-center"
      >
        <span className="relative block h-3 w-6">
          <span
            className={`absolute left-0 block h-px w-6 bg-primary transition-transform duration-300 ${
              open ? "top-1.5 rotate-45" : "top-0"
            }`}
          />
          <span
            className={`absolute left-0 block h-px w-6 bg-primary transition-transform duration-300 ${
              open ? "top-1.5 -rotate-45" : "top-3"
            }`}
          />
        </span>
      </button>

      <div
        id="mobile-menu"
        hidden={!open}
        className="fixed inset-0 z-40 overflow-y-auto bg-secondary px-5 pt-24 pb-10 md:px-10"
      >
        <nav aria-label="모바일 메뉴">
          <ul className="flex flex-col">
            {MAIN_NAV.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href} className="border-b border-line">
                  <Link
                    href={item.href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={`block py-5 text-xl font-medium tracking-[0.12em] ${
                      active ? "text-primary" : "text-sub"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Link
          href={QUOTE_CTA.href}
          onClick={close}
          className="mt-10 flex h-14 items-center justify-center bg-primary text-sm font-medium tracking-wider text-secondary"
        >
          {QUOTE_CTA.label}
        </Link>
        <MobileAccountLinks onNavigate={close} />
      </div>
    </div>
  );
}
