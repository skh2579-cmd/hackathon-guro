import "server-only";
// 메일 발송 (spec §8.1 비밀번호 재설정, §12 신규 견적·문의 알림)
// - Resend(https://resend.com) REST API 를 직접 호출 — 별도 패키지 없음. 무료 요금제: 하루 100통 · 월 3,000통
// - RESEND_API_KEY / MAIL_FROM 이 없으면 메일 기능 전체가 꺼진 상태로 동작한다 (오류 없이 건너뜀)

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export function isMailConfigured(): boolean {
  return !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

/** 신규 견적·문의 알림을 받을 관리자 주소 (쉼표로 여러 개) */
export function adminNotifyRecipients(): string[] {
  return (process.env.ADMIN_NOTIFY_EMAIL ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

export type MailMessage = { to: string | string[]; subject: string; text: string; html?: string; replyTo?: string };

/** 메일 1통 발송. 설정이 없으면 false, 발송 실패 시 예외 */
export async function sendMail(message: MailMessage): Promise<boolean> {
  if (!isMailConfigured()) return false;
  const res = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM,
      to: Array.isArray(message.to) ? message.to : [message.to],
      subject: message.subject,
      text: message.text,
      html: message.html ?? textToHtml(message.text),
      reply_to: message.replyTo,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new MailError(res.status, (await res.text()).slice(0, 200));
  return true;
}

/** Resend 가 발송을 거부했을 때. 403 = 도메인 인증 전(가입 메일로만 발송 가능) 또는 발신 주소 문제 */
export class MailError extends Error {
  constructor(
    readonly status: number,
    detail: string,
  ) {
    super(`메일 발송 실패 (${status}): ${detail}`);
  }
}

/** 알림 메일 — 실패해도 예외를 던지지 않는다 (접수 자체는 이미 DB 에 저장됨) */
export async function notifyAdmins(subject: string, lines: string[], replyTo?: string): Promise<void> {
  const to = adminNotifyRecipients();
  if (!isMailConfigured() || to.length === 0) return;
  try {
    await sendMail({ to, subject, text: lines.join("\n"), replyTo });
  } catch (e) {
    console.error("[mail] 관리자 알림 실패", e);
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function textToHtml(text: string): string {
  const body = escapeHtml(text)
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')
    .replace(/\n/g, "<br>");
  return `<div style="font-family:sans-serif;font-size:14px;line-height:1.7;color:#22211e">${body}</div>`;
}
