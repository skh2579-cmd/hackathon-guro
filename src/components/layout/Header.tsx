import Link from "next/link";
import { QUOTE_CTA, SITE } from "@/constants/site";
import { Container } from "@/components/common/Container";
import { AccountLink } from "./AccountLink";
import { DesktopNav } from "./DesktopNav";
import { MobileNav } from "./MobileNav";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-primary/5 bg-background/90 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between md:h-20">
        {/* 이미지 로고가 준비되면 public/logos 에 추가 후 교체 */}
        <Link href="/" aria-label={`${SITE.name} 홈`} className="relative z-50 flex flex-col leading-none text-primary">
          <span className="font-display text-xl tracking-[0.2em] md:text-[1.375rem]">{SITE.name}</span>
          <span className="mt-1.5 text-[9px] font-medium tracking-[0.42em] text-sub">PRINT STUDIO</span>
        </Link>

        <DesktopNav />

        <div className="flex items-center gap-2">
          <AccountLink />
          <Link
            href={QUOTE_CTA.href}
            className="hidden h-10 items-center rounded-full bg-secondary px-5 text-[13px] font-medium text-primary shadow-soft transition-colors hover:bg-background lg:flex"
          >
            {QUOTE_CTA.label}
          </Link>
          <MobileNav />
        </div>
      </Container>
    </header>
  );
}
