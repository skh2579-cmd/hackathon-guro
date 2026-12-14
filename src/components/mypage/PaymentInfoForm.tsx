"use client";
// 고객: 입금자명·세금계산서/현금영수증 요청 (입금 대기 주문만)

import { useRouter } from "next/navigation";
import { useState } from "react";
import { savePaymentInfo } from "@/app/actions/orders";
import { Field, FormMessage, Select, SubmitButton, TextInput } from "@/components/common/form";
import { RECEIPT_TYPE_LABELS } from "@/constants/statuses";
import type { ReceiptType } from "@/generated/prisma/enums";

export function PaymentInfoForm({ orderId, initial }: { orderId: string; initial: { depositorName: string | null; receiptType: ReceiptType; receiptInfo: string | null } }) {
  const router = useRouter();
  const [form, setForm] = useState({ depositorName: initial.depositorName ?? "", receiptType: initial.receiptType, receiptInfo: initial.receiptInfo ?? "" });
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const id = (k: string) => `pi-${orderId.slice(0, 8)}-${k}`;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setMessage(null);
    const result = await savePaymentInfo(orderId, form);
    setPending(false);
    setMessage(result.ok ? { type: "success", text: "저장했습니다. 입금 확인 시 참고하겠습니다." } : { type: "error", text: result.error });
    if (result.ok) router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 md:grid-cols-[1fr_160px_1.4fr]">
        <Field label="입금자명" htmlFor={id("name")} hint="주문자명과 다를 때 알려 주세요.">
          <TextInput id={id("name")} value={form.depositorName} onChange={(e) => setForm({ ...form, depositorName: e.target.value })} maxLength={50} />
        </Field>
        <Field label="증빙" htmlFor={id("type")}>
          <Select id={id("type")} value={form.receiptType} onChange={(e) => setForm({ ...form, receiptType: e.target.value as ReceiptType })}>
            {Object.entries(RECEIPT_TYPE_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        {form.receiptType !== "none" && (
          <Field
            label={form.receiptType === "tax_invoice" ? "사업자등록번호 · 받을 이메일" : "휴대폰 번호 또는 사업자등록번호"}
            htmlFor={id("info")}
            required
          >
            <TextInput
              id={id("info")}
              value={form.receiptInfo}
              onChange={(e) => setForm({ ...form, receiptInfo: e.target.value })}
              maxLength={300}
              placeholder={form.receiptType === "tax_invoice" ? "123-45-67890, tax@company.com" : "010-0000-0000"}
            />
          </Field>
        )}
      </div>
      {message && <FormMessage type={message.type}>{message.text}</FormMessage>}
      <SubmitButton pending={pending}>입금 정보 저장</SubmitButton>
    </form>
  );
}
