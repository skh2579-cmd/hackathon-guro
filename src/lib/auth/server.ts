import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { io } from "next/cache";
import { headers } from "next/headers";
import { isMailConfigured, sendMail } from "@/lib/mail";
import { getDb, isDatabaseConfigured } from "@/lib/prisma";
import type { Actor, Role } from "./actor";

// Better Auth (spec §8.1 이메일 가입·로그인·로그아웃·비밀번호 재설정·로그인 유지)
// 비밀번호 재설정 메일: 메일 설정(RESEND_API_KEY, MAIL_FROM)이 있을 때만 켜짐. 없으면 /forgot-password 에서 연락처 안내
const vercelUrl = (host?: string) => (host ? `https://${host}` : undefined);

function createAuth() {
  const baseURL = process.env.BETTER_AUTH_URL ?? vercelUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ?? vercelUrl(process.env.VERCEL_URL);
  return betterAuth({
    baseURL,
    // Vercel 미리보기 배포 주소도 허용
    trustedOrigins: [baseURL, vercelUrl(process.env.VERCEL_URL), vercelUrl(process.env.VERCEL_BRANCH_URL)].filter((v): v is string => !!v),
    database: prismaAdapter(getDb(), { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      // 재설정 후 다른 기기의 로그인은 모두 해제
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: isMailConfigured()
        ? async ({ user, url }) => {
            await sendMail({
              to: user.email,
              subject: "[TWO&ART] 비밀번호 재설정 안내",
              text: [
                `${user.name || "고객"}님, 안녕하세요. 투앤아트입니다.`,
                "",
                "아래 링크에서 새 비밀번호를 설정해 주세요. 링크는 1시간 동안 유효합니다.",
                url,
                "",
                "본인이 요청하지 않았다면 이 메일을 무시하셔도 됩니다. 비밀번호는 바뀌지 않습니다.",
              ].join("\n"),
            });
          }
        : undefined,
    },
    // 로그인·가입 시도 제한: 운영은 Better Auth 기본(10초에 3회). E2E 테스트 서버만 완화 (scripts/e2e.mjs)
    rateLimit:
      process.env.E2E_RELAXED_RATE_LIMIT === "1"
        ? { customRules: { "/sign-in/email": { window: 10, max: 20 }, "/sign-up/email": { window: 10, max: 20 } } }
        : undefined,
    session: {
      // 로그인 상태 유지 (spec §8.1): 30일, 1일마다 갱신. '로그인 상태 유지' 미선택 시 브라우저 세션
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    user: {
      additionalFields: {
        phone: { type: "string", required: false },
        // 관리자 권한은 클라이언트에서 변경 불가 (spec §10.1)
        role: { type: "string", required: false, defaultValue: "customer", input: false },
      },
    },
    plugins: [nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;
// DB 클라이언트(getDb)마다 인증 인스턴스 1개 — 계층별 Prisma 클라이언트와 짝을 맞춘다
const globalForAuth = globalThis as unknown as { authByDb?: WeakMap<object, Auth> };

export function getAuth(): Auth {
  const db = getDb();
  const map = (globalForAuth.authByDb ??= new WeakMap());
  let auth = map.get(db);
  if (!auth) {
    auth = createAuth();
    map.set(db, auth);
  }
  return auth;
}

/** 현재 요청의 로그인 사용자 (서버 컴포넌트·Server Action·Route Handler 에서 사용) */
export async function getCurrentActor(): Promise<Actor> {
  // 요청 헤더를 먼저 읽어 prerender 단계에서는 여기서 멈추게 한다 (인증 객체 생성 전)
  const requestHeaders = await headers();
  // 인증 라이브러리가 내부에서 난수·시간을 쓰므로 prerender 에서 제외 (요청 시에는 즉시 통과)
  await io();
  if (!isDatabaseConfigured()) return null; // DB 미설정 배포 환경: 비로그인으로 취급
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const role = (session.user as { role?: string }).role === "admin" ? "admin" : "customer";
  return { userId: session.user.id, role: role satisfies Role };
}
