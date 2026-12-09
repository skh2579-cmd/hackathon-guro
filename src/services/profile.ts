import "server-only";
import { requireUser, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { optionalText, requirePhone, requireText } from "@/lib/validations/common";

/** 내 정보 (spec §8.2) — 계정(profiles) + 고객 정보(customers) */
export async function getMyProfile(actor: Actor) {
  const user = requireUser(actor);
  const profile = await getDb().user.findUniqueOrThrow({
    where: { id: user.userId },
    select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true, customer: { select: { id: true, companyName: true } } },
  });
  return profile;
}

/** 내 정보 수정. 고객 레코드가 없으면 함께 만든다 (견적 시 자동 입력용). 이메일·권한은 변경 불가 */
export async function updateMyProfile(actor: Actor, input: { name: string; phone?: string | null; companyName?: string | null }) {
  const user = requireUser(actor);
  const name = requireText(input.name, "이름", 50);
  const phone = input.phone?.trim() ? requirePhone(input.phone) : null;
  const companyName = optionalText(input.companyName, 100);
  return getDb().$transaction(async (tx) => {
    const updated = await tx.user.update({ where: { id: user.userId }, data: { name, phone } });
    const existing = await tx.customer.findUnique({ where: { userId: user.userId } });
    if (existing) {
      await tx.customer.update({ where: { id: existing.id }, data: { contactName: name, companyName, ...(phone ? { phone } : {}) } });
    } else if (phone) {
      await tx.customer.create({ data: { userId: user.userId, contactName: name, phone, email: updated.email, companyName } });
    }
    return updated;
  });
}
