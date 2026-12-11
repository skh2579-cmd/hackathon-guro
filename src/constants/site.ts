// 사이트 전역 상수. 메뉴/브랜드 문구는 여기서만 관리한다.
// 전화번호·이메일·주소·운영시간 등 확인되지 않은 회사 정보는 여기에 하드코딩하지 않는다.
// (spec §5.7 — 추후 관리자 설정 항목으로 DB에서 관리)

export const SITE = {
  name: "TWO&ART",
  nameKo: "투앤아트",
  slogan: "YOUR DESIGN, OUR PRINT.",
  /** 세리프 제목용 표기 (같은 문장, 문장형 대소문자) */
  sloganDisplay: "Your design, our print.",
  sloganKo: "당신의 디자인을 가장 완벽한 프린팅으로.",
  mainCopy:
    "원하는 디자인을 가장 선명하게, 투앤아트의 전문 프린팅 기술로 완성합니다.",
} as const;

export type NavItem = {
  label: string;
  href: string;
};

// spec §5.1 전체 메뉴
export const MAIN_NAV: readonly NavItem[] = [
  { label: "HOME", href: "/" },
  { label: "PRINTING", href: "/printing" },
  { label: "SERVICE", href: "/service" },
  { label: "PORTFOLIO", href: "/portfolio" },
  { label: "PROCESS", href: "/process" },
  { label: "DESIGN STUDIO", href: "/design-studio" },
  { label: "QUOTE", href: "/quote" },
  { label: "CONTACT", href: "/contact" },
];

export const QUOTE_CTA: NavItem = { label: "견적 문의하기", href: "/quote" };
