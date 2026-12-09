import { formatDateTime } from "@/lib/utils/format";

type Log = { id: string; summary: string; createdAt: Date; actor: { name: string; email: string } | null };

export function ActivityList({ logs }: { logs: Log[] }) {
  if (logs.length === 0) return <p className="text-sm text-sub">기록이 없습니다.</p>;
  return (
    <ol className="flex flex-col gap-2.5">
      {logs.map((l) => (
        <li key={l.id} className="flex flex-col gap-0.5 border-l-2 border-line pl-3 text-sm">
          <span className="text-primary">{l.summary}</span>
          <span className="text-xs text-sub">
            {formatDateTime(l.createdAt)} · {l.actor?.name ?? "알 수 없음"}
          </span>
        </li>
      ))}
    </ol>
  );
}
