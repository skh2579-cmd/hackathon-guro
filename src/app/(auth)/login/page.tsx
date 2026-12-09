import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeading } from "@/components/auth/AuthHeading";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "로그인" };

export default function LoginPage() {
  return (
    <>
      <AuthHeading eyebrow="Welcome back." title="로그인" description="견적·주문 내역과 저장한 디자인을 확인할 수 있습니다." />
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
