"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/common/form";
import { authClient, safeRedirect } from "@/lib/auth/client";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.email({ email: email.trim(), password, rememberMe: remember });
    if (error) {
      setPending(false);
      setError(error.status === 429 ? "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요." : "이메일 또는 비밀번호가 올바르지 않습니다.");
      return;
    }
    router.replace(safeRedirect(params.get("redirect")));
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      {params.get("reset") === "1" && !error && <FormMessage type="success">비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요.</FormMessage>}
      <Field label="이메일" htmlFor="login-email" required>
        <TextInput id="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label="비밀번호" htmlFor="login-password" required>
        <TextInput id="login-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </Field>
      <div className="flex items-center justify-between text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-primary">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-[#22211e]" />
          로그인 상태 유지
        </label>
        <Link href="/forgot-password" className="text-sub hover:text-primary">
          비밀번호 찾기
        </Link>
      </div>
      {error && <FormMessage type="error">{error}</FormMessage>}
      <SubmitButton pending={pending}>로그인</SubmitButton>
      <p className="text-center text-sm text-sub">
        아직 회원이 아니신가요?{" "}
        <Link href={`/signup${params.get("redirect") ? `?redirect=${encodeURIComponent(safeRedirect(params.get("redirect")))}` : ""}`} className="font-medium text-primary underline-offset-4 hover:underline">
          회원가입
        </Link>
      </p>
    </form>
  );
}
