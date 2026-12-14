"use client";
// 고객: 받는 방법·배송지 입력·수정 (출고·취소 전 주문만)

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveShipping } from "@/app/actions/orders";
import { FormMessage, SubmitButton } from "@/components/common/form";
import { ShippingFields, type ShippingValue } from "@/components/common/ShippingFields";

export function ShippingInfoForm({ orderId, initial, pickupAddress }: { orderId: string; initial: ShippingValue; pickupAddress: string | null }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setMessage(null);
    const result = await saveShipping(orderId, value);
    setPending(false);
    setMessage(result.ok ? { type: "success", text: "배송지를 저장했습니다." } : { type: "error", text: result.error });
    if (result.ok) router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <ShippingFields idPrefix={`ms-${orderId.slice(0, 8)}`} value={value} onChange={setValue} pickupAddress={pickupAddress} />
      {message && <FormMessage type={message.type}>{message.text}</FormMessage>}
      <SubmitButton pending={pending}>배송지 저장</SubmitButton>
    </form>
  );
}
