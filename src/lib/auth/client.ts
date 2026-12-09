"use client";
// 브라우저용 Better Auth 클라이언트 (로그인 폼, 헤더 계정 메뉴)
import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields({
      user: { phone: { type: "string", required: false }, role: { type: "string", required: false, input: false } },
    }),
  ],
});

/** 로그인 후 이동할 경로 검증 — 외부 주소로의 이동(오픈 리다이렉트) 방지 */
export function safeRedirect(path: string | null | undefined, fallback = "/mypage"): string {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return fallback;
  return path;
}
