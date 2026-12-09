import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "primary" | "outline" | "light" | "outline-light";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-secondary hover:opacity-80",
  outline: "border border-primary text-primary hover:bg-primary hover:text-secondary",
  light: "bg-secondary text-primary hover:opacity-85",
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
      className={`inline-flex h-12 items-center justify-center px-7 text-sm font-medium tracking-wider transition-all duration-200 md:h-14 md:px-9 ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}
