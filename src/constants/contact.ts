// 회사 연락처 — 사용자에게 확인받은 정보만 기록한다. (spec §5.7)
// 실제 값은 DB(site_settings). 이 상수는 ① seed 초기 데이터 ② DB 미설정 환경의 대체 표시에만 쓰인다.
// null 인 항목은 화면에 표시하지 않는다.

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
