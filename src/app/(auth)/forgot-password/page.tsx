import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "@/components/auth/AuthHeading";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { telHref } from "@/constants/contact";
import { isMailConfigured } from "@/lib/mail";
import { getSiteSettings } from "@/services/cached";

export const metadata: Metadata = { title: "비밀번호 찾기" };

// 메일 설정(RESEND_API_KEY, MAIL_FROM)이 있으면 재설정 링크 메일, 없으면 연락처 안내 (spec §8.1)
export default async function ForgotPasswordPage() {
  if (isMailConfigured()) {
    return (
      <>
        <AuthHeading eyebrow="Forgot password?" title="비밀번호 찾기" description="가입하신 이메일 주소를 입력하시면 비밀번호 재설정 링크를 보내드립니다." />
        <ForgotPasswordForm />
        <BackToLogin />
      </>
    );
  }

  const contact = await getSiteSettings();
  return (
    <>
      <AuthHeading eyebrow="Forgot password?" title="비밀번호 찾기" description="온라인 비밀번호 재설정은 준비 중입니다. 아래 연락처로 가입하신 이메일을 알려주시면 확인 후 도와드리겠습니다." />
      <ul className="flex flex-col border-t border-primary/10">
        {contact.phone && (
          <li className="flex justify-between border-b border-primary/10 py-5 text-sm">
            <span className="text-sub">전화</span>
            <a href={telHref(contact.phone)} className="font-medium text-primary">{contact.phone}</a>
          </li>
        )}
        {contact.email && (
          <li className="flex justify-between border-b border-primary/10 py-5 text-sm">
            <span className="text-sub">이메일</span>
            <a href={`mailto:${contact.email}`} className="font-medium text-primary">{contact.email}</a>
          </li>
        )}
      </ul>
      <BackToLogin />
    </>
  );
}

function BackToLogin() {
  return (
    <Link href="/login" className="mt-8 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
      로그인으로 돌아가기
    </Link>
  );
}
