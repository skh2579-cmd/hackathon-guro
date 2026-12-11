import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeading } from "@/components/auth/AuthHeading";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = { title: "회원가입" };

export default function SignupPage() {
  return (
    <>
      <AuthHeading eyebrow="Join Two&Art." title="회원가입" description="회원가입 없이도 견적 문의를 할 수 있습니다. 가입하면 견적·주문 내역과 디자인을 한곳에서 관리할 수 있습니다." />
      <Suspense>
        <SignupForm />
      </Suspense>
    </>
  );
}
