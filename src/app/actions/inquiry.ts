"use server";

import { runAction, type ActionResult } from "@/lib/actions/result";
import { getCurrentActor } from "@/lib/auth/server";
import { ValidationError } from "@/lib/validations/common";
import { createInquiry } from "@/services/inquiries";
import { INQUIRY_TYPES } from "@/constants/statuses";

export type InquiryFormInput = {
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  inquiryType: string;
  subject: string;
  content: string;
  privacyConsent: boolean;
  website: string;
};


/** 고객 문의 등록 — 회원·비회원 */
export async function submitInquiry(input: InquiryFormInput): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    if (input.website) throw new ValidationError("요청을 처리할 수 없습니다.");
    if (!(INQUIRY_TYPES as readonly string[]).includes(input.inquiryType)) throw new ValidationError("문의 유형을 선택해 주세요.");
    const inquiry = await createInquiry(await getCurrentActor(), input);
    return { id: inquiry.id };
  });
}
