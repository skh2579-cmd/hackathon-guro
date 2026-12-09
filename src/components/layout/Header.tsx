import Link from "next/link";
import { QUOTE_CTA, SITE } from "@/constants/site";
import { Container } from "@/components/common/Container";
import { AccountLink } from "./AccountLink";
import { DesktopNav } from "./DesktopNav";
import { MobileNav } from "./MobileNav";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-secondary/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between md:h-20">
        {/* 이미지 로고가 준비되면 public/logos 에 추가 후 교체 */}
        <Link
          href="/"
          aria-label={`${SITE.name} 홈`}
          className="relative z-50 text-lg font-bold tracking-[0.25em] text-primary md:text-xl"
        >
          {SITE.name}
        </Link>

        <DesktopNav />

        <div className="flex items-center gap-2">
          <AccountLink />
          <Link
            href={QUOTE_CTA.href}
            className="hidden h-10 items-center bg-primary px-5 text-[13px] font-medium tracking-wider text-secondary transition-opacity hover:opacity-80 lg:flex"
          >
            {QUOTE_CTA.label}
          </Link>
          <MobileNav />
        </div>
      </Container>
    </header>
  );
}
