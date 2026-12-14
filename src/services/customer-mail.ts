import "server-only";
// 고객에게 보내는 안내 메일 (견적 안내, 주문 확정·입금 안내, 입금 확인) 공통 처리
// - 회사 연락처 꼬리말, 회신 주소, 발송 실패 사유를 관리자에게 보여줄 문장으로 바꾸기
import { adminNotifyRecipients, isMailConfigured, MailError, sendMail } from "@/lib/mail";
import { ValidationError } from "@/lib/validations/common";
import { loadSiteSettings } from "./settings";

/** 고객 메일 주소 — 접수 때 입력한 이메일, 없으면 회원 계정 이메일 */
export function customerEmail(customerEmailValue: string, accountEmail?: string | null): string | null {
  return customerEmailValue.trim() || accountEmail || null;
}

/**
 * 고객에게 안내 메일 1통. 보내지 못하면 ValidationError (관리자 화면에 그대로 표시할 문장).
 * lines 뒤에 회사 연락처 꼬리말이 붙는다.
 */
export async function sendCustomerMail(to: string | null, subject: string, lines: string[]): Promise<string> {
  if (!to) throw new ValidationError("고객 이메일이 없어 메일을 보낼 수 없습니다. 전화·문자로 안내해 주세요.");
  if (!isMailConfigured()) throw new ValidationError("메일 설정(RESEND_API_KEY, MAIL_FROM)이 없어 메일을 보낼 수 없습니다.");

  const contact = await loadSiteSettings();
  const body = [...lines, "", "궁금한 점이 있으시면 이 메일에 회신하시거나 아래 연락처로 문의해 주세요."];
  if (contact.phone) body.push(`전화: ${contact.phone}`);
  if (contact.email) body.push(`이메일: ${contact.email}`);
  if (contact.businessHours) body.push(`상담 시간: ${contact.businessHours}`);
  body.push("", "감사합니다.", "TWO&ART PRINT STUDIO");

  try {
    await sendMail({ to, subject, text: body.join("\n"), replyTo: contact.email ?? adminNotifyRecipients()[0] });
  } catch (e) {
    console.error("[mail] 고객 메일 실패", subject, e);
    if (e instanceof MailError && e.status === 403) {
      throw new ValidationError("메일 도메인 인증 전이라 고객에게 보낼 수 없습니다. 도메인을 Resend에 인증하고 MAIL_FROM을 바꾸면 발송됩니다. (지금은 Resend 가입 메일로만 발송 가능)");
    }
    throw new ValidationError("메일 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
  }
  return to;
}
