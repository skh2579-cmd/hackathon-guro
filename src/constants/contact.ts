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
  email: "twonart@twonart.com",
  address: "서울특별시 성북구 정릉로 307 (정릉동) 라온유상가 B201호",
  // ⚠️ 임의 값(placeholder) — 실제 카카오톡 채널 주소로 교체 필요. 수정 경로는 README "카카오톡 채널 주소 변경" 참고
  kakaoChannelUrl: "https://pf.kakao.com/_townart",
  businessHours: "평일 10:00 ~ 18:00 (점심시간 12:00 ~ 13:00) · 토·일·공휴일 휴무",
};

export const telHref = (phone: string) => `tel:${phone.replace(/[^0-9+]/g, "")}`;
