// 사업자·운영 정보 — 기존 투앤아트 사이트(twonart.com, 카페24) 푸터·이용안내에서 옮겨 온 값.
// 전자상거래법상 사이트 하단에 표시해야 하는 사업자 정보를 포함한다.
// 연락처(대표 전화·이메일·주소·운영시간)는 관리자 설정(DB site_settings)에서 관리하므로 contact.ts 참고.

export const BUSINESS = {
  /** 법인명(상호) */
  companyName: "(주)아하바프로젝트",
  ceo: "이지연",
  /** 사업자 등록번호 */
  registrationNumber: "244-86-01433",
  /** 통신판매업 신고번호 */
  mailOrderNumber: "제 2019-서울성북1184 호",
  privacyOfficer: { name: "김희연", email: "twonart@twonart.com" },
  fax: "02-928-6178",
  postalCode: "02719",
  /** 업태·종목 (사업자등록증 기재 내용) — 견적서·거래명세서에 표시. 모르면 null (빈칸으로 인쇄) */
  businessType: null as string | null,
  businessItem: null as string | null,
  address: "서울특별시 성북구 정릉로 307 (정릉동) 라온유상가 B201호",
} as const;

/** 고객센터 (기존 사이트 CUSTOMER CENTER) */
export const CUSTOMER_CENTER = {
  phone: "02-928-6174",
  hours: ["평일 10:00 ~ 18:00 (점심시간 12:00 ~ 13:00)", "토요일, 일요일, 공휴일 휴무"],
  note: "통화량이 많을 때는 문의 게시판(온라인 문의)으로 문의해 주세요.",
} as const;

/** 견적서 유효기간 (견적일로부터) */
export const QUOTE_VALID_DAYS = 14;

/** 무통장 입금 계좌 */
export const BANK_ACCOUNT = {
  bank: "기업은행",
  number: "011-125471-04-018",
  holder: "(주)아하바프로젝트",
  note: "입금자명이 주문자명과 다르면 입금 확인이 늦어질 수 있습니다.",
} as const;

/** 택배사 */
export const COURIER = {
  name: "로젠택배",
  phone: "1588-9988",
  /** 송장번호 배송 조회 주소 */
  trackingUrl: (trackingNumber: string) => `https://www.ilogen.com/web/personal/trace/${encodeURIComponent(trackingNumber.replace(/[\s-]/g, ""))}`,
} as const;

/** 교환·반품 주소 */
export const RETURN_ADDRESS = `${BUSINESS.address} ${BUSINESS.companyName}`;

/** 공식 SNS (기존 사이트 상단 링크) */
export const SOCIAL_LINKS: readonly { label: string; href: string }[] = [
  { label: "Instagram", href: "https://www.instagram.com/twonart_" },
  { label: "Blog", href: "https://blog.naver.com/twonart" },
  { label: "Facebook", href: "https://www.facebook.com/twonart" },
  { label: "YouTube", href: "https://www.youtube.com/channel/UC4YY4Z8e3-3D9QUefQuNQvA" },
];

/** 회사소개 (기존 사이트 ABOUT US) */
export const ABOUT_US =
  "TWO&ART는 TWENTY&ARTIST의 약칭으로, 20대의 지치지 않는 열정을 지향하며 아티스트와의 협업으로 보다 뛰어난 디자인의 프린트 제품을 제공하는 DIGITAL PRINTING 및 디자인 회사입니다.";

/** 하단 정책 링크 */
export const POLICY_NAV: readonly { label: string; href: string }[] = [
  { label: "이용약관", href: "/terms" },
  { label: "개인정보처리방침", href: "/privacy" },
  { label: "이용안내", href: "/guide" },
];
