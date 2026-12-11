import Link from "next/link";
import { MAIN_NAV, SITE } from "@/constants/site";
import { Container } from "@/components/common/Container";
import { telHref } from "@/constants/contact";
import { BANK_ACCOUNT, BUSINESS, COURIER, CUSTOMER_CENTER, POLICY_NAV, SOCIAL_LINKS } from "@/constants/business";
import { getSiteSettings } from "@/services/cached";

// 연락처는 관리자 설정(DB site_settings)에서 읽고, 값이 있는 항목만 표시 (spec §5.7, §10.11)
// 사업자 정보·계좌·택배는 기존 투앤아트 사이트 정보 (constants/business.ts)
export async function Footer() {
  const contact = await getSiteSettings();
  return (
    <footer className="border-t border-primary/10 bg-background text-primary">
      <Container className="flex flex-col gap-12 py-14 md:py-20">
        <div className="flex flex-col gap-12 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-4">
            <p className="flex flex-col leading-none">
              <span className="font-display text-2xl tracking-[0.2em]">{SITE.name}</span>
              <span className="mt-2 text-[9px] font-medium tracking-[0.42em] text-sub">PRINT STUDIO</span>
            </p>
            <p className="font-display text-lg text-sub">{SITE.sloganDisplay}</p>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-sub">
              {SOCIAL_LINKS.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-primary">
                    {s.label}
                  </a>
                </li>
              ))}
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

        <div className="grid gap-10 border-t border-primary/10 pt-10 text-sm md:grid-cols-3">
          <section className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold tracking-[0.12em]">CUSTOMER CENTER</h2>
            <a href={telHref(CUSTOMER_CENTER.phone)} className="font-display text-2xl hover:underline">
              {CUSTOMER_CENTER.phone}
            </a>
            <ul className="flex flex-col gap-1 text-xs leading-relaxed text-sub">
              {CUSTOMER_CENTER.hours.map((h) => (
                <li key={h}>{h}</li>
              ))}
              {contact.phone && (
                <li>
                  대표 전화{" "}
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
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold tracking-[0.12em]">BANK INFO</h2>
            <p className="text-primary">
              {BANK_ACCOUNT.bank} {BANK_ACCOUNT.number}
            </p>
            <p className="text-xs text-sub">예금주 {BANK_ACCOUNT.holder}</p>
            <p className="text-xs text-sub">※ {BANK_ACCOUNT.note}</p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold tracking-[0.12em]">DELIVERY</h2>
            <p className="text-primary">
              {COURIER.name} {COURIER.phone}
            </p>
            <p className="text-xs leading-relaxed text-sub">교환·반품 주소 {BUSINESS.address}</p>
          </section>
        </div>

        <div className="flex flex-col gap-4 border-t border-primary/10 pt-6">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
            {POLICY_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={`transition-colors hover:text-primary ${item.href === "/privacy" ? "font-semibold text-primary" : "text-sub"}`}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <address className="flex flex-col gap-1 text-xs not-italic leading-relaxed text-sub">
            <span>
              법인명(상호) {BUSINESS.companyName} · 대표자 {BUSINESS.ceo} · 사업자 등록번호 {BUSINESS.registrationNumber} ·{" "}
              <a href={`https://www.ftc.go.kr/bizCommPop.do?wrkr_no=${BUSINESS.registrationNumber.replace(/-/g, "")}`} target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
                사업자정보확인
              </a>
            </span>
            <span>
              통신판매업 신고 {BUSINESS.mailOrderNumber} · 개인정보보호책임자 {BUSINESS.privacyOfficer.name}({BUSINESS.privacyOfficer.email})
            </span>
            <span>
              팩스 {BUSINESS.fax} · 주소 ({BUSINESS.postalCode}) {contact.address ?? BUSINESS.address}
            </span>
          </address>
        </div>
      </Container>
      <div className="bg-primary text-[11.5px] tracking-[0.12em] text-secondary/75">
        <Container className="flex flex-col gap-1 py-4 sm:flex-row sm:justify-between">
          <span>
            © {SITE.name} · {BUSINESS.companyName}
          </span>
          <span>All rights reserved.</span>
        </Container>
      </div>
    </footer>
  );
}
