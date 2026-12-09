import type { ReactNode } from "react";

type SectionHeadingProps = {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  tone?: "dark" | "light";
  className?: string;
};

export function SectionHeading({ eyebrow, title, description, tone = "dark", className = "" }: SectionHeadingProps) {
  const titleColor = tone === "dark" ? "text-primary" : "text-secondary";
  const descColor = tone === "dark" ? "text-sub" : "text-secondary/60";
  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      <p className="text-xs font-medium tracking-[0.3em] text-accent">{eyebrow}</p>
      <h2 className={`text-3xl font-semibold leading-tight tracking-tight md:text-5xl ${titleColor}`}>{title}</h2>
      {description && <p className={`max-w-2xl text-base leading-relaxed md:text-lg ${descColor}`}>{description}</p>}
    </div>
  );
}
