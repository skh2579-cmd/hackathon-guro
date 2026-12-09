import "server-only";
import { AuthorizationError, NotFoundError } from "@/lib/auth/actor";
import { ValidationError } from "@/lib/validations/common";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

/** Server Action 공통 오류 처리 — 사용자에게 보여줄 수 있는 오류만 메시지로, 나머지는 서버 로그 */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof ValidationError || e instanceof AuthorizationError || e instanceof NotFoundError) {
      return { ok: false, error: e.message };
    }
    console.error("[action]", e);
    return { ok: false, error: "처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." };
  }
}
