"use client";

import { useState } from "react";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/common/form";
import { authClient } from "@/lib/auth/client";

/** 비밀번호 재설정 메일 요청 — 가입 여부와 관계없이 같은 안내를 보여준다 (가입 여부 노출 방지) */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("이메일 주소를 확인해 주세요.");
      return;
    }
    setPending(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({ email: value, redirectTo: "/reset-password" });
    setPending(false);
    if (error) {
      setError(error.status === 429 ? "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." : "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <FormMessage type="success">
        {`입력하신 주소로 가입된 계정이 있으면 재설정 링크를 보냈습니다.\n메일이 보이지 않으면 스팸함을 확인해 주세요. 링크는 1시간 동안 유효합니다.`}
      </FormMessage>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <Field label="가입한 이메일" htmlFor="forgot-email" required>
        <TextInput id="forgot-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      {error && <FormMessage type="error">{error}</FormMessage>}
      <SubmitButton pending={pending}>재설정 링크 받기</SubmitButton>
    </form>
  );
}
