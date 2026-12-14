// 관리자 공통 UI (서버 컴포넌트)
import Link from "next/link";
import type { ReactNode } from "react";

export function AdminTitle({ title, description, back, action }: { title: string; description?: ReactNode; back?: { href: string; label: string }; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-2">
        {back && (
          <Link href={back.href} className="text-xs text-sub hover:text-primary">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-primary md:text-3xl">{title}</h1>
        {description && <p className="text-sm text-sub">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, children, action, className = "" }: { title?: string; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <section className={`border border-line bg-secondary ${className}`}>
      {title && (
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-sm font-semibold text-primary">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function StatCard({ label, value, href, tone = "default" }: { label: string; value: ReactNode; href?: string; tone?: "default" | "accent" }) {
  const body = (
    <div className={`flex h-full flex-col gap-2 border border-line p-5 transition-colors ${tone === "accent" ? "bg-primary text-secondary" : "bg-secondary hover:bg-background"}`}>
      <span className={`text-xs ${tone === "accent" ? "text-secondary/60" : "text-sub"}`}>{label}</span>
      <span className="text-2xl font-semibold md:text-3xl">{value}</span>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

type Search = Record<string, string | undefined>;
const qs = (base: Search, patch: Search) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...patch })) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
};

/** 상태 필터 탭 (링크) */
export function FilterTabs({
  basePath,
  current,
  options,
  search,
  param = "status",
  allLabel = "전체",
}: {
  basePath: string;
  current?: string;
  options: { value: string; label: string }[];
  search: Search;
  /** 바꿀 검색 조건 이름 (기본 status) */
  param?: string;
  allLabel?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap gap-1.5">
      {[{ value: "", label: allLabel }, ...options].map((o) => {
        const active = (current ?? "") === o.value;
        return (
          <Link
            key={o.value}
            href={`${basePath}${qs(search, { [param]: o.value || undefined, page: undefined })}`}
            className={`border px-3 py-1.5 text-xs ${active ? "border-primary bg-primary text-secondary" : "border-line bg-secondary text-sub hover:text-primary"}`}
          >
            {o.label}
          </Link>
        );
      })}
    </div>
  );
}

/** 검색 (GET 폼) */
export function SearchBox({ basePath, value, placeholder, hidden }: { basePath: string; value?: string; placeholder: string; hidden?: Search }) {
  return (
    <form action={basePath} className="mb-4 flex gap-2">
      {Object.entries(hidden ?? {}).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <input name="q" defaultValue={value} placeholder={placeholder} className="h-10 w-full max-w-sm border border-line bg-secondary px-3 text-sm outline-none focus:border-primary" />
      <button type="submit" className="h-10 bg-primary px-4 text-sm text-secondary">검색</button>
    </form>
  );
}

export function Pagination({ basePath, page, pageCount, total, search }: { basePath: string; page: number; pageCount: number; total: number; search: Search }) {
  return (
    <div className="mt-4 flex items-center justify-between text-xs text-sub">
      <span>총 {total.toLocaleString()}건</span>
      {pageCount > 1 && (
        <div className="flex items-center gap-1">
          {page > 1 && (
            <Link href={`${basePath}${qs(search, { page: String(page - 1) })}`} className="border border-line bg-secondary px-3 py-1.5 hover:text-primary">
              이전
            </Link>
          )}
          <span className="px-2">
            {page} / {pageCount}
          </span>
          {page < pageCount && (
            <Link href={`${basePath}${qs(search, { page: String(page + 1) })}`} className="border border-line bg-secondary px-3 py-1.5 hover:text-primary">
              다음
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

/** 단순 표 — 좁은 화면에서는 가로 스크롤 */
export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto border border-line bg-secondary">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-line bg-background text-xs text-sub">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {empty ? (
            <tr>
              <td colSpan={head.length} className="px-4 py-12 text-center text-sub">
                데이터가 없습니다.
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

export const Td = ({ children, className = "" }: { children: ReactNode; className?: string }) => <td className={`px-4 py-3 align-top ${className}`}>{children}</td>;

export function RowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-medium text-primary underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}

export function Detail({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-[120px_1fr]">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-sub">{k}</dt>
          <dd className="break-all text-primary">{v ?? "-"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Badge({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "accent" | "muted" | "danger" }) {
  const cls = {
    default: "bg-primary text-secondary",
    accent: "bg-accent/20 text-[#6f5f40]",
    muted: "bg-background text-sub border border-line",
    danger: "bg-red-50 text-red-700",
  }[tone];
  return <span className={`inline-block px-2 py-0.5 text-xs font-medium whitespace-nowrap ${cls}`}>{children}</span>;
}

export const AdminSkeleton = () => <p className="py-10 text-sm text-sub">불러오는 중…</p>;

/** searchParams 를 문자열 맵으로 */
export function toSearch(sp: Record<string, string | string[] | undefined>): Search {
  const out: Search = {};
  for (const [k, v] of Object.entries(sp)) out[k] = Array.isArray(v) ? v[0] : v;
  return out;
}
