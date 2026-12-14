"use server";

import { after } from "next/server";
import type { PrintSideOption } from "@/generated/prisma/enums";
import { runAction, type ActionResult } from "@/lib/actions/result";
import { getCurrentActor } from "@/lib/auth/server";
import { ValidationError } from "@/lib/validations/common";
import { notifyAdmins } from "@/lib/mail";
import { siteUrl } from "@/lib/site-url";
import { createQuote } from "@/services/quotes";
import { formatAddress, type ShippingInput } from "@/lib/validations/shipping";
import { formatSizes } from "@/lib/sizes";

const PRINT_SIDE_LABELS: Record<PrintSideOption, string> = { front: "앞면", back: "뒷면", both: "양면" };

export type QuoteFormInput = {
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  clothingType: string;
  quantity: string;
  /** 사이즈별 수량 (빈 칸 "") */
  sizeQuantities: Record<string, string>;
  printSide: PrintSideOption;
  printSize: string;
  desiredDueDate: string;
  requestContent: string;
  designId: string;
  attachmentIds: string[];
  privacyConsent: boolean;
  /** 받는 방법·배송지 (선택) */
  shipping: ShippingInput;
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
      sizeQuantities: input.sizeQuantities,
      printSide: input.printSide,
      printSize: input.printSize,
      desiredDueDate: parseDate(input.desiredDueDate),
      requestContent: input.requestContent,
      designId: input.designId || null,
      attachmentIds: input.attachmentIds,
      privacyConsent: input.privacyConsent,
      shipping: input.shipping,
    });
    // 관리자 알림 메일 (메일 설정이 있을 때만, 응답 후 발송)
    after(() =>
      notifyAdmins(
        `[TWO&ART] 새 견적 요청 ${quote.quoteNumber} — ${input.contactName.trim()}`,
        [
          `새 견적 요청이 접수되었습니다. (${quote.quoteNumber})`,
          "",
          `업체명: ${input.companyName.trim() || "-"}`,
          `담당자: ${input.contactName.trim()}`,
          `연락처: ${input.phone.trim()}`,
          `이메일: ${input.email.trim() || "-"}`,
          `의류: ${quote.clothingType} · ${quote.quantity}장 · ${PRINT_SIDE_LABELS[quote.printSide]}`,
          `사이즈: ${formatSizes(quote.sizeQuantities) || "미정"}`,
          `첨부 파일: ${input.attachmentIds.length}개${quote.designId ? " · DESIGN STUDIO 디자인 연결" : ""}`,
          `받는 방법: ${quote.deliveryMethod === "pickup" ? "방문 수령" : quote.address ? `택배 · ${formatAddress(quote)}` : "택배 (배송지 미입력)"}`,
          "",
          `관리자 화면: ${siteUrl()}/admin/quotes/${quote.id}`,
        ],
        input.email.trim() || undefined,
      ),
    );
    return { quoteNumber: quote.quoteNumber };
  });
}
