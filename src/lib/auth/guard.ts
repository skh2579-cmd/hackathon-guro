import "server-only";
import { redirect } from "next/navigation";
import { getCurrentActor } from "./server";

/** 로그인 필수 페이지 — 비로그인 시 로그인 화면으로 (spec §11.1 서버 측 확인) */
export async function requireLogin(returnTo: string) {
  const actor = await getCurrentActor();
  if (!actor) redirect(`/login?redirect=${encodeURIComponent(returnTo)}`);
  return actor;
}

/** 관리자 페이지 — 비로그인·일반 회원은 관리자 로그인 화면으로 (spec §9, §11.1 서버 측 확인) */
export async function requireAdminPage(returnTo = "/admin") {
  const actor = await getCurrentActor();
  if (!actor) redirect(`/admin/login?redirect=${encodeURIComponent(returnTo)}`);
  if (actor.role !== "admin") redirect("/admin/login?error=forbidden");
  return actor;
}
