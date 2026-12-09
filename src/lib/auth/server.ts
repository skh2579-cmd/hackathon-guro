import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { getDb } from "@/lib/prisma";
import type { Actor, Role } from "./actor";

// Better Auth (spec §8.1 이메일 가입·로그인·로그아웃·비밀번호 재설정·로그인 유지)
// 로그인/회원가입 화면과 /api/auth 핸들러는 PHASE 5 에서 연결한다.
function createAuth() {
  return betterAuth({
    database: prismaAdapter(getDb(), { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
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
const globalForAuth = globalThis as unknown as { auth?: Auth };

export function getAuth(): Auth {
  if (!globalForAuth.auth) globalForAuth.auth = createAuth();
  return globalForAuth.auth;
}

/** 현재 요청의 로그인 사용자 (서버 컴포넌트·Server Action·Route Handler 에서 사용) */
export async function getCurrentActor(): Promise<Actor> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const role = (session.user as { role?: string }).role === "admin" ? "admin" : "customer";
  return { userId: session.user.id, role: role satisfies Role };
}
