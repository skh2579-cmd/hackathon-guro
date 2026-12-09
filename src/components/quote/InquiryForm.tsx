"use client";

import { useState } from "react";
import { submitInquiry } from "@/app/actions/inquiry";
import { Field, FormMessage, Honeypot, PrivacyConsent, Select, SubmitButton, TextArea, TextInput } from "@/components/common/form";
import { INQUIRY_PRIVACY } from "@/constants/privacy";
import { INQUIRY_TYPES } from "@/constants/statuses";

const EMPTY = { companyName: "", contactName: "", phone: "", email: "", inquiryType: INQUIRY_TYPES[0] as string, subject: "", content: "" };

/** 고객 문의 (회원·비회원) — 관리자 문의 관리(spec §9.7) / 마이페이지 문의 내역(spec §8.2) */
export function InquiryForm() {
  const [form, setForm] = useState(EMPTY);
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (!consent) return setMessage({ type: "error", text: "개인정보 수집·이용에 동의해 주세요." });
    setPending(true);
    const result = await submitInquiry({ ...form, privacyConsent: consent, website });
    setPending(false);
    if (!result.ok) return setMessage({ type: "error", text: result.error });
    setForm(EMPTY);
    setConsent(false);
    setMessage({ type: "success", text: "문의가 접수되었습니다. 확인 후 연락드리겠습니다." });
  };

  return (
    <form onSubmit={onSubmit} className="relative flex flex-col gap-5" noValidate>
      <Honeypot value={website} onChange={setWebsite} />
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="업체명 또는 고객명" htmlFor="i-company">
          <TextInput id="i-company" value={form.companyName} onChange={set("companyName")} maxLength={100} />
        </Field>
        <Field label="담당자명" htmlFor="i-contact" required>
          <TextInput id="i-contact" autoComplete="name" value={form.contactName} onChange={set("contactName")} maxLength={50} />
        </Field>
        <Field label="연락처" htmlFor="i-phone" required>
          <TextInput id="i-phone" type="tel" autoComplete="tel" placeholder="010-0000-0000" value={form.phone} onChange={set("phone")} />
        </Field>
        <Field label="이메일" htmlFor="i-email" required>
          <TextInput id="i-email" type="email" autoComplete="email" value={form.email} onChange={set("email")} />
        </Field>
        <Field label="문의 유형" htmlFor="i-type" required>
          <Select id="i-type" value={form.inquiryType} onChange={set("inquiryType")}>
            {INQUIRY_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </Field>
        <Field label="제목" htmlFor="i-subject" required>
          <TextInput id="i-subject" value={form.subject} onChange={set("subject")} maxLength={200} />
        </Field>
      </div>
      <Field label="문의 내용" htmlFor="i-content" required>
        <TextArea id="i-content" value={form.content} onChange={set("content")} maxLength={5000} />
      </Field>
      <PrivacyConsent id="i-consent" notice={INQUIRY_PRIVACY} checked={consent} onChange={setConsent} />
      {message && <FormMessage type={message.type}>{message.text}</FormMessage>}
      <SubmitButton pending={pending}>문의하기</SubmitButton>
    </form>
  );
}
