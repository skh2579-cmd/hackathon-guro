// Better Auth 엔드포인트 (가입·로그인·로그아웃·세션)
import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth/server";

export const { GET, POST } = toNextJsHandler((request) => getAuth().handler(request));
