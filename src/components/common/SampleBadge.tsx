// 테스트용 샘플 이미지 표시 — 실제 작업물로 오인되지 않도록 (spec §5.5)
export function SampleBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-block bg-primary/80 px-2 py-1 text-[10px] font-medium tracking-[0.2em] text-secondary ${className}`}
    >
      SAMPLE
    </span>
  );
}
