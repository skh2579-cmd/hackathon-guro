"use server";

import type { PrintSideOption } from "@/generated/prisma/enums";
import { runAction, type ActionResult } from "@/lib/actions/result";
import { getCurrentActor } from "@/lib/auth/server";
import { ValidationError } from "@/lib/validations/common";
import { createQuote } from "@/services/quotes";

export type QuoteFormInput = {
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  clothingType: string;
  quantity: string;
  printSide: PrintSideOption;
  printSize: string;
  desiredDueDate: string;
  requestContent: string;
  designId: string;
  attachmentIds: string[];
  privacyConsent: boolean;
  /** 봇 차단용 숨은 입력 — 사람이면 비어 있음 */
  website: string;
};

function parseDate(value: string): Date | null {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new ValidationError("희망 납기 날짜 형식이 올바르지 않습니다.");
  const d = new Date(`${value}T00:00:00Z`);
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  if (Number.isNaN(d.getTime()) || d < today) throw new ValidationError("희망 납기는 오늘 이후 날짜로 선택해 주세요.");
  return d;
}

/** 견적 접수 (spec §7) — 회원·비회원 */
export async function submitQuote(input: QuoteFormInput): Promise<ActionResult<{ quoteNumber: string }>> {
  return runAction(async () => {
    if (input.website) throw new ValidationError("요청을 처리할 수 없습니다.");
    const actor = await getCurrentActor();
    const quote = await createQuote(actor, {
      companyName: input.companyName,
      contactName: input.contactName,
      phone: input.phone,
      email: input.email,
      clothingType: input.clothingType,
      quantity: Number(input.quantity),
      printSide: input.printSide,
      printSize: input.printSize,
      desiredDueDate: parseDate(input.desiredDueDate),
      requestContent: input.requestContent,
      designId: input.designId || null,
      attachmentIds: input.attachmentIds,
      privacyConsent: input.privacyConsent,
    });
    return { quoteNumber: quote.quoteNumber };
  });
}
