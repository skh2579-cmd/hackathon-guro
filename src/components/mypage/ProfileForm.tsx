"use client";

import { useState } from "react";
import { saveProfile } from "@/app/actions/profile";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/common/form";

export function ProfileForm({ initial, email }: { initial: { name: string; phone: string; companyName: string }; email: string }) {
  const [form, setForm] = useState(initial);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setMessage(null);
    const result = await saveProfile(form);
    setPending(false);
    setMessage(result.ok ? { type: "success", text: "저장했습니다." } : { type: "error", text: result.error });
  };

  return (
    <form onSubmit={onSubmit} className="flex max-w-lg flex-col gap-5" noValidate>
      <Field label="이메일" htmlFor="p-email" hint="이메일은 변경할 수 없습니다.">
        <TextInput id="p-email" value={email} readOnly disabled />
      </Field>
      <Field label="이름" htmlFor="p-name" required>
        <TextInput id="p-name" value={form.name} onChange={set("name")} maxLength={50} />
      </Field>
      <Field label="연락처" htmlFor="p-phone" hint="견적 문의 시 자동으로 입력됩니다.">
        <TextInput id="p-phone" type="tel" placeholder="010-0000-0000" value={form.phone} onChange={set("phone")} />
      </Field>
      <Field label="업체명" htmlFor="p-company">
        <TextInput id="p-company" value={form.companyName} onChange={set("companyName")} maxLength={100} />
      </Field>
      {message && <FormMessage type={message.type}>{message.text}</FormMessage>}
      <SubmitButton pending={pending}>저장</SubmitButton>
    </form>
  );
}
