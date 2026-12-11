"use client"; // 오류 화면은 클라이언트 컴포넌트여야 한다

import Link from "next/link";
import { useEffect } from "react";

// 페이지 표시 중 예기치 못한 오류 (500) — 다시 시도 / 홈으로
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-5 py-24 text-center md:py-32">
      <p className="font-display text-5xl text-primary md:text-6xl">Sorry.</p>
      <h1 className="text-lg font-semibold text-primary">일시적인 오류가 발생했습니다</h1>
      <p className="max-w-md text-sm leading-[1.8] text-sub">잠시 후 다시 시도해 주세요. 문제가 계속되면 전화나 카카오톡으로 문의해 주세요.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="inline-flex h-12 items-center rounded-full bg-primary px-7 text-sm font-medium text-secondary shadow-press hover:bg-[#34322d]">
          다시 시도
        </button>
        <Link href="/" className="inline-flex h-12 items-center rounded-full bg-secondary px-7 text-sm font-medium text-primary shadow-soft hover:bg-background">
          홈으로
        </Link>
      </div>
      {digest && <p className="text-xs text-sub/70">오류 코드: {digest}</p>}
    </main>
  );
}
