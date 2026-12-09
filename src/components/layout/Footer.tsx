import Link from "next/link";
import { MAIN_NAV, SITE } from "@/constants/site";
import { Container } from "@/components/common/Container";
import { telHref } from "@/constants/contact";
import { getSiteSettings } from "@/services/cached";

// 연락처는 관리자 설정(DB site_settings)에서 읽고, 값이 있는 항목만 표시 (spec §5.7, §10.11)
export async function Footer() {
  const contact = await getSiteSettings();
  return (
    <footer className="bg-primary text-secondary">
      <Container className="flex flex-col gap-12 py-14 md:py-20">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-3">
            <p className="text-xl font-bold tracking-[0.25em]">{SITE.name}</p>
            <p className="text-sm tracking-[0.15em] text-accent">{SITE.slogan}</p>
            <p className="text-sm text-secondary/60">{SITE.sloganKo}</p>
            <ul className="mt-4 flex flex-col gap-1.5 text-sm text-secondary/60">
              {contact.phone && (
                <li>
                  T.{" "}
                  <a href={telHref(contact.phone)} className="hover:text-secondary">
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  E.{" "}
                  <a href={`mailto:${contact.email}`} className="hover:text-secondary">
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.address && <li>A. {contact.address}</li>}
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
