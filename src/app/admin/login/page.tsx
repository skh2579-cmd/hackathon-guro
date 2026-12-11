import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = { title: "관리자 로그인 | TWO&ART", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-primary px-5 py-16">
      <div className="w-full max-w-sm bg-secondary p-8 md:p-10">
        <p className="text-xs font-medium tracking-[0.3em] text-accent">TWO&amp;ART ADMIN</p>
        <h1 className="mt-3 mb-8 text-2xl font-semibold text-primary">관리자 로그인</h1>
        <Suspense>
          <AdminLoginForm />
        </Suspense>
        <Link href="/" className="mt-8 block text-center text-xs text-sub hover:text-primary">
          홈페이지로 돌아가기
        </Link>
      </div>
    </main>
  );
}
