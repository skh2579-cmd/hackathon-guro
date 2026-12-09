"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Field, FormMessage, PrivacyConsent, SubmitButton, TextInput } from "@/components/common/form";
import { SIGNUP_PRIVACY } from "@/constants/privacy";
import { authClient, safeRedirect } from "@/lib/auth/client";

export function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) return setError("이름을 입력해 주세요.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) return setError("이메일 형식이 올바르지 않습니다.");
    if (form.phone.trim() && !/^0\d{8,10}$/.test(form.phone.replace(/[\s-]/g, ""))) return setError("연락처 형식이 올바르지 않습니다.");
    if (form.password.length < 8) return setError("비밀번호는 8자 이상이어야 합니다.");
    if (form.password !== form.confirm) return setError("비밀번호 확인이 일치하지 않습니다.");
    if (!consent) return setError("개인정보 수집·이용에 동의해 주세요.");

    setPending(true);
    const { error } = await authClient.signUp.email({
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      phone: form.phone.trim() || undefined,
    });
    if (error) {
      setPending(false);
      setError(error.code === "USER_ALREADY_EXISTS" || error.status === 422 ? "이미 가입된 이메일입니다." : error.status === 429 ? "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." : "회원가입을 완료하지 못했습니다.");
      return;
    }
    router.replace(safeRedirect(params.get("redirect")));
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <Field label="이름" htmlFor="signup-name" required>
        <TextInput id="signup-name" autoComplete="name" value={form.name} onChange={set("name")} maxLength={50} />
      </Field>
      <Field label="이메일" htmlFor="signup-email" required>
        <TextInput id="signup-email" type="email" autoComplete="email" value={form.email} onChange={set("email")} />
      </Field>
      <Field label="연락처" htmlFor="signup-phone" hint="견적 문의 시 자동으로 입력됩니다.">
        <TextInput id="signup-phone" type="tel" autoComplete="tel" placeholder="010-0000-0000" value={form.phone} onChange={set("phone")} />
      </Field>
      <Field label="비밀번호" htmlFor="signup-password" required hint="8자 이상">
        <TextInput id="signup-password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} />
      </Field>
      <Field label="비밀번호 확인" htmlFor="signup-confirm" required>
        <TextInput id="signup-confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
      </Field>
      <PrivacyConsent id="signup-consent" notice={SIGNUP_PRIVACY} checked={consent} onChange={setConsent} />
      {error && <FormMessage type="error">{error}</FormMessage>}
      <SubmitButton pending={pending}>회원가입</SubmitButton>
      <p className="text-center text-sm text-sub">
        이미 회원이신가요?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          로그인
        </Link>
      </p>
    </form>
  );
}
