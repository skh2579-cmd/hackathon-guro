import "server-only";
import { CONTACT, type ContactInfo } from "@/constants/contact";
import { requireAdmin, type Actor } from "@/lib/auth/actor";
import { getDb, isDatabaseConfigured } from "@/lib/prisma";

/** 캐시 태그 — 설정을 바꾸는 Server Action 에서 revalidateTag(SETTINGS_TAG) 호출 */
export const SETTINGS_TAG = "site-settings";

const EMPTY: ContactInfo = { phone: null, email: null, address: null, kakaoChannelUrl: null, businessHours: null };

/** 사이트 설정 (연락처 등). DB 미설정 환경에서는 확인된 상수 값 사용. 페이지에서는 cached.ts 의 캐시 버전 사용 */
export async function loadSiteSettings(): Promise<ContactInfo> {
  if (!isDatabaseConfigured()) return CONTACT;
  const row = await getDb().siteSetting.findUnique({ where: { id: 1 } });
  if (!row) return EMPTY;
  return {
    phone: row.phone,
    email: row.email,
    address: row.address,
    kakaoChannelUrl: row.kakaoChannelUrl,
    businessHours: row.businessHours,
  };
}

const clean = (v: string | null | undefined) => {
  const t = v?.trim();
  return t ? t : null;
};

/** 관리자 설정 변경 (PHASE 6 관리자 SETTINGS 에서 사용) */
export async function updateSiteSettings(actor: Actor, input: Partial<ContactInfo>) {
  requireAdmin(actor);
  const data = {
    phone: clean(input.phone),
    email: clean(input.email),
    address: clean(input.address),
    kakaoChannelUrl: clean(input.kakaoChannelUrl),
    businessHours: clean(input.businessHours),
  };
  return getDb().siteSetting.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
}
