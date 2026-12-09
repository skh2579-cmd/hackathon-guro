import Link from "next/link";
import type { ReactNode } from "react";

// 알약형 버튼 — 기본은 얇은 테두리, 주요 동작만 채움
type Variant = "primary" | "outline" | "light" | "outline-light";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-secondary hover:bg-[#2a2a2a]",
  outline: "border border-primary/25 text-primary hover:border-primary hover:bg-secondary",
  light: "bg-secondary text-primary hover:bg-background",
  "outline-light": "border border-secondary/40 text-secondary hover:border-secondary",
};

type LinkButtonProps = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
};

export function LinkButton({ href, children, variant = "primary", className = "" }: LinkButtonProps) {
  return (
    <Link
      href={href}
      className={`inline-flex h-12 items-center justify-center rounded-full px-7 text-sm font-medium transition-colors duration-200 md:h-[52px] md:px-8 ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}
