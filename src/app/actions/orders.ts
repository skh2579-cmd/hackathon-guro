"use server";

import { revalidatePath } from "next/cache";
import type { ReceiptType } from "@/generated/prisma/enums";
import { runAction, type ActionResult } from "@/lib/actions/result";
import { getCurrentActor } from "@/lib/auth/server";
import type { ShippingInput } from "@/lib/validations/shipping";
import { submitMyPaymentInfo, submitMyShipping } from "@/services/orders";

/** 고객: 입금자명·증빙 요청 저장 (본인 주문, 입금 대기일 때만 — 서버에서 검사) */
export async function savePaymentInfo(orderId: string, input: { depositorName: string; receiptType: ReceiptType; receiptInfo: string }): Promise<ActionResult> {
  return runAction(async () => {
    await submitMyPaymentInfo(await getCurrentActor(), orderId, input);
    revalidatePath("/mypage/orders");
    revalidatePath("/admin", "layout");
    return undefined;
  });
}

/** 고객: 받는 방법·배송지 저장 (본인 주문, 출고·취소 전 — 서버에서 검사) */
export async function saveShipping(orderId: string, input: ShippingInput): Promise<ActionResult> {
  return runAction(async () => {
    await submitMyShipping(await getCurrentActor(), orderId, input);
    revalidatePath("/mypage/orders");
    revalidatePath("/admin", "layout");
    return undefined;
  });
}
