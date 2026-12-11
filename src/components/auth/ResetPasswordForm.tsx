"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/common/form";
import { authClient } from "@/lib/auth/client";

/** 메일의 재설정 링크로 들어와 새 비밀번호 설정 (?token=… / 만료 시 ?error=INVALID_TOKEN) */
export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token || params.get("error")) {
    return (
      <div className="flex flex-col gap-6">
        <FormMessage type="error">링크가 만료되었거나 올바르지 않습니다. 재설정 메일을 다시 요청해 주세요.</FormMessage>
        <Link href="/forgot-password" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          재설정 메일 다시 받기
        </Link>
      </div>
    );
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("비밀번호는 8자 이상이어야 합니다.");
    if (password !== confirm) return setError("비밀번호가 서로 다릅니다.");
    setPending(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    if (error) {
      setPending(false);
      setError("링크가 만료되었거나 이미 사용되었습니다. 재설정 메일을 다시 요청해 주세요.");
      return;
    }
    router.replace("/login?reset=1");
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <Field label="새 비밀번호" htmlFor="reset-password" required hint="8자 이상">
        <TextInput id="reset-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </Field>
      <Field label="새 비밀번호 확인" htmlFor="reset-confirm" required>
        <TextInput id="reset-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
      </Field>
      {error && <FormMessage type="error">{error}</FormMessage>}
      <SubmitButton pending={pending}>비밀번호 변경</SubmitButton>
    </form>
  );
}
