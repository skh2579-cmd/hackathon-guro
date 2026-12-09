import "server-only";
import { redirect } from "next/navigation";
import { getCurrentActor } from "./server";

/** 로그인 필수 페이지 — 비로그인 시 로그인 화면으로 (spec §11.1 서버 측 확인) */
export async function requireLogin(returnTo: string) {
  const actor = await getCurrentActor();
  if (!actor) redirect(`/login?redirect=${encodeURIComponent(returnTo)}`);
  return actor;
}
