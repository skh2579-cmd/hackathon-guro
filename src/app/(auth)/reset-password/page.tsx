import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeading } from "@/components/auth/AuthHeading";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "비밀번호 재설정", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeading eyebrow="New password." title="비밀번호 재설정" description="새로 사용할 비밀번호를 입력해 주세요. 변경 후 다른 기기의 로그인은 해제됩니다." />
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
