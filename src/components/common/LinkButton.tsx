import Link from "next/link";
import type { ReactNode } from "react";

// 알약형 버튼 (K 시안) — 주요 동작은 검정, 보조 동작은 살짝 떠 보이는 크림색
type Variant = "primary" | "outline" | "light" | "outline-light";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-secondary shadow-press hover:bg-[#34322d]",
  outline: "bg-secondary text-primary shadow-soft hover:bg-background",
  light: "bg-secondary text-primary hover:bg-background",
  "outline-light": "border border-secondary/40 text-secondary hover:border-secondary",
};

type LinkButtonProps = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  /** 글자 뒤 가는 화살표 */
  arrow?: boolean;
  className?: string;
};

export function LinkButton({ href, children, variant = "primary", arrow = false, className = "" }: LinkButtonProps) {
  return (
    <Link
      href={href}
      className={`inline-flex h-12 items-center justify-center gap-3.5 rounded-full px-7 text-sm font-medium tracking-[0.02em] transition-colors duration-200 md:h-[52px] md:px-8 ${VARIANTS[variant]} ${className}`}
    >
      {children}
      {arrow && <span className="arrow" aria-hidden />}
    </Link>
  );
}
