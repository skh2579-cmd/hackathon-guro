import Link from "next/link";
import type { ReactNode } from "react";

export function MypageTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-3 border-b border-primary/10 pb-6 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-primary md:text-3xl">{title}</h1>
        {description && <p className="text-sm text-sub">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ text, href, cta }: { text: string; href?: string; cta?: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-[1.5rem] border border-dashed border-primary/15 px-6 py-14 text-center">
      <p className="text-sm text-sub">{text}</p>
      {href && cta && (
        <Link href={href} className="rounded-full inline-flex h-11 items-center bg-primary px-5 text-sm font-medium text-secondary hover:opacity-80">
          {cta}
        </Link>
      )}
    </div>
  );
}

export function StatusBadge({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "accent" | "muted" }) {
  const cls = tone === "accent" ? "bg-accent/15 text-[#7a6a4c]" : tone === "muted" ? "bg-background text-sub" : "bg-primary text-secondary";
  return <span className={`inline-block px-2.5 py-1 text-xs font-medium ${cls}`}>{children}</span>;
}

export function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-sub">{label}</dt>
      <dd className="text-sm text-primary">{children}</dd>
    </div>
  );
}

export const ListSkeleton = () => <p className="py-10 text-sm text-sub">불러오는 중…</p>;
