// 테스트용 샘플 이미지 표시 — 실제 작업물로 오인되지 않도록 (spec §5.5)
export function SampleBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-block rounded-full bg-secondary/90 px-3 py-1 text-[11px] font-medium text-primary shadow-sm backdrop-blur ${className}`}>
      Sample
    </span>
  );
}
