// 회사 연락처 — 사용자에게 확인받은 정보만 기록한다. (spec §5.7)
// null 인 항목은 화면에 표시하지 않는다. 추후 관리자 설정(DB)으로 이전 예정 (spec §10.11)

export type ContactInfo = {
  phone: string | null;
  email: string | null;
  address: string | null;
  kakaoChannelUrl: string | null;
  businessHours: string | null;
};

export const CONTACT: ContactInfo = {
  phone: "010-4933-2532",
  email: "ghseo@twonart.com",
  address: "서울특별시 성북구 정릉로 307 B201",
  kakaoChannelUrl: null, // 미확인
  businessHours: null, // 미확인
};

export const telHref = (phone: string) => `tel:${phone.replace(/[^0-9+]/g, "")}`;
