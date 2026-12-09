// 요청 주체(로그인 사용자 / 비회원)와 권한 검사 — RLS 대신 서버에서 강제 (spec §11.2, §11.3)

export type Role = "customer" | "admin";

/** 로그인 사용자. 비회원은 null */
export type Actor = { userId: string; role: Role } | null;

export class AuthorizationError extends Error {
  constructor(message = "권한이 없습니다.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

export class NotFoundError extends Error {
  constructor(message = "데이터를 찾을 수 없습니다.") {
    super(message);
    this.name = "NotFoundError";
  }
}

export function isAdmin(actor: Actor): boolean {
  return actor?.role === "admin";
}

export function requireUser(actor: Actor): NonNullable<Actor> {
  if (!actor) throw new AuthorizationError("로그인이 필요합니다.");
  return actor;
}

export function requireAdmin(actor: Actor): NonNullable<Actor> {
  if (!actor || actor.role !== "admin") throw new AuthorizationError("관리자만 접근할 수 있습니다.");
  return actor;
}

/**
 * 본인 데이터 조회 조건. 관리자는 전체, 고객은 user_id 일치, 비회원은 조회 불가.
 * Prisma where 절에 그대로 합성해서 쓴다.
 */
export function ownerFilter(actor: Actor): { userId?: string } {
  if (isAdmin(actor)) return {};
  return { userId: requireUser(actor).userId };
}
