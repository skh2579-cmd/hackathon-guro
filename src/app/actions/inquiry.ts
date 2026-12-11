"use server";

import { after } from "next/server";
import { runAction, type ActionResult } from "@/lib/actions/result";
import { getCurrentActor } from "@/lib/auth/server";
import { ValidationError } from "@/lib/validations/common";
import { createInquiry } from "@/services/inquiries";
import { INQUIRY_TYPES } from "@/constants/statuses";
import { notifyAdmins } from "@/lib/mail";
import { siteUrl } from "@/lib/site-url";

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
    // 관리자 알림 메일 (메일 설정이 있을 때만, 응답 후 발송)
    after(() =>
      notifyAdmins(
        `[TWO&ART] 새 문의 — ${inquiry.subject}`,
        [
          "새 문의가 접수되었습니다.",
          "",
          `유형: ${inquiry.inquiryType}`,
          `담당자: ${input.contactName.trim()}${input.companyName.trim() ? ` (${input.companyName.trim()})` : ""}`,
          `연락처: ${input.phone.trim()}`,
          `이메일: ${input.email.trim() || "-"}`,
          "",
          inquiry.content.length > 500 ? `${inquiry.content.slice(0, 500)}…` : inquiry.content,
          "",
          `관리자 화면: ${siteUrl()}/admin/inquiries/${inquiry.id}`,
        ],
        input.email.trim() || undefined,
      ),
    );
    return { id: inquiry.id };
  });
}
