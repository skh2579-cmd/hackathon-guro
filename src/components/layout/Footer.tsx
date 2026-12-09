import Link from "next/link";
import { MAIN_NAV, SITE } from "@/constants/site";
import { Container } from "@/components/common/Container";
import { telHref } from "@/constants/contact";
import { getSiteSettings } from "@/services/cached";

// 연락처는 관리자 설정(DB site_settings)에서 읽고, 값이 있는 항목만 표시 (spec §5.7, §10.11)
export async function Footer() {
  const contact = await getSiteSettings();
  return (
    <footer className="border-t border-primary/10 bg-secondary text-primary">
      <Container className="flex flex-col gap-12 py-14 md:py-20">
        <div className="flex flex-col gap-12 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-4">
            <p className="font-display text-3xl">{SITE.name}</p>
            <p className="font-display text-lg text-sub">{SITE.sloganDisplay}</p>
            <ul className="mt-2 flex flex-col gap-1.5 text-sm text-sub">
              {contact.phone && (
                <li>
                  전화{" "}
                  <a href={telHref(contact.phone)} className="text-primary hover:underline">
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  이메일{" "}
                  <a href={`mailto:${contact.email}`} className="text-primary hover:underline">
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.address && <li>주소 {contact.address}</li>}
            </ul>
          </div>

          <nav aria-label="푸터 메뉴">
            <ul className="grid grid-cols-2 gap-x-12 gap-y-3 sm:grid-cols-4">
              {MAIN_NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-xs tracking-[0.08em] text-sub transition-colors hover:text-primary">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="border-t border-primary/10 pt-6 text-xs text-sub">© {SITE.name}. All rights reserved.</p>
      </Container>
    </footer>
  );
}
