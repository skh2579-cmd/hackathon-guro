import Link from "next/link";
import { MAIN_NAV, SITE } from "@/constants/site";
import { Container } from "@/components/common/Container";
import { CONTACT, telHref } from "@/constants/contact";

// 연락처는 확인된 정보만 표시 (spec §5.7). 추후 관리자 설정(DB)으로 이전 (spec §10.11)
export function Footer() {
  return (
    <footer className="bg-primary text-secondary">
      <Container className="flex flex-col gap-12 py-14 md:py-20">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-3">
            <p className="text-xl font-bold tracking-[0.25em]">{SITE.name}</p>
            <p className="text-sm tracking-[0.15em] text-accent">{SITE.slogan}</p>
            <p className="text-sm text-secondary/60">{SITE.sloganKo}</p>
            <ul className="mt-4 flex flex-col gap-1.5 text-sm text-secondary/60">
              {CONTACT.phone && (
                <li>
                  T.{" "}
                  <a href={telHref(CONTACT.phone)} className="hover:text-secondary">
                    {CONTACT.phone}
                  </a>
                </li>
              )}
              {CONTACT.email && (
                <li>
                  E.{" "}
                  <a href={`mailto:${CONTACT.email}`} className="hover:text-secondary">
                    {CONTACT.email}
                  </a>
                </li>
              )}
              {CONTACT.address && <li>A. {CONTACT.address}</li>}
            </ul>
          </div>

          <nav aria-label="푸터 메뉴">
            <ul className="grid grid-cols-2 gap-x-10 gap-y-3 sm:grid-cols-4">
              {MAIN_NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs tracking-[0.12em] text-secondary/60 transition-colors hover:text-secondary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="border-t border-secondary/15 pt-6 text-xs text-secondary/40">
          © {SITE.name}. All rights reserved.
        </p>
      </Container>
    </footer>
  );
}
