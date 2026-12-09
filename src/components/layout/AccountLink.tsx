"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

// 헤더 계정 아이콘 — 로그인 상태는 브라우저에서 확인 (페이지 정적 캐시 유지)
export function AccountLink() {
  const { data, isPending } = authClient.useSession();
  const loggedIn = !!data?.user;
  return (
    <Link
      href={loggedIn ? "/mypage" : "/login"}
      aria-label={loggedIn ? "마이페이지" : "로그인"}
      title={loggedIn ? "마이페이지" : "로그인"}
      className={`relative z-50 hidden h-10 w-10 items-center justify-center text-primary transition-opacity hover:opacity-60 lg:flex ${isPending ? "opacity-40" : ""}`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
      </svg>
      {loggedIn && <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />}
    </Link>
  );
}

/** 모바일 메뉴용 계정 링크 */
export function MobileAccountLinks({ onNavigate }: { onNavigate: () => void }) {
  const { data } = authClient.useSession();
  const router = useRouter();
  if (data?.user) {
    return (
      <div className="mt-6 grid grid-cols-2 gap-2">
        <Link href="/mypage" onClick={onNavigate} className="flex h-12 items-center justify-center rounded-full border border-primary/15 text-sm text-primary">
          마이페이지
        </Link>
        <button
          type="button"
          onClick={async () => {
            await authClient.signOut();
            onNavigate();
            router.push("/");
            router.refresh();
          }}
          className="flex h-12 items-center justify-center rounded-full border border-primary/15 text-sm text-sub"
        >
          로그아웃
        </button>
      </div>
    );
  }
  return (
    <div className="mt-6 grid grid-cols-2 gap-2">
      <Link href="/login" onClick={onNavigate} className="flex h-12 items-center justify-center rounded-full border border-primary/15 text-sm text-primary">
        로그인
      </Link>
      <Link href="/signup" onClick={onNavigate} className="flex h-12 items-center justify-center rounded-full border border-primary/15 text-sm text-sub">
        회원가입
      </Link>
    </div>
  );
}
