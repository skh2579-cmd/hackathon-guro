"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/common/form";
import { authClient, safeRedirect } from "@/lib/auth/client";

export function AdminLoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(params.get("error") === "forbidden" ? "관리자 권한이 없는 계정입니다." : null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    const { data, error } = await authClient.signIn.email({ email: email.trim(), password, rememberMe: false });
    if (error) {
      setPending(false);
      return setError(error.status === 429 ? "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요." : "이메일 또는 비밀번호가 올바르지 않습니다.");
    }
    // 화면 안내용 확인 — 실제 권한 검사는 서버(관리자 페이지)에서 다시 한다
    if ((data?.user as { role?: string } | undefined)?.role !== "admin") {
      await authClient.signOut();
      setPending(false);
      return setError("관리자 권한이 없는 계정입니다.");
    }
    const target = safeRedirect(params.get("redirect"), "/admin");
    router.replace(target.startsWith("/admin") ? target : "/admin");
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <Field label="관리자 이메일" htmlFor="admin-email" required>
        <TextInput id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="비밀번호" htmlFor="admin-password" required>
        <TextInput id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      {error && <FormMessage type="error">{error}</FormMessage>}
      <SubmitButton pending={pending}>관리자 로그인</SubmitButton>
    </form>
  );
}
