// 포트폴리오 데이터 — 현재는 테스트용 샘플 이미지만 있음 (isSample: true).
// 실제 고객 작업물처럼 보이지 않도록 화면에 SAMPLE 표시를 한다 (spec §5.5).
// PHASE 4/6 에서 DB + 관리자 등록 기능으로 대체한다.

export const PORTFOLIO_CATEGORIES = ["단체복", "기업 의류", "브랜드 의류", "개인 커스텀"] as const;
export type PortfolioCategory = (typeof PORTFOLIO_CATEGORIES)[number];

export type PortfolioItem = {
  id: string;
  title: string;
  description: string;
  category: PortfolioCategory;
  image: string;
  isSample: boolean;
};

export const PORTFOLIO_ITEMS: readonly PortfolioItem[] = [
  { id: "s1", title: "워드마크 화이트 티셔츠", description: "흰색 반팔 티셔츠 앞면 레터링 인쇄 (테스트 이미지)", category: "브랜드 의류", image: "/images/sample/portfolio-01.svg", isSample: true },
  { id: "s2", title: "서클 그래픽 블랙 티셔츠", description: "검정 반팔 티셔츠 앞면 그래픽 인쇄 (테스트 이미지)", category: "브랜드 의류", image: "/images/sample/portfolio-02.svg", isSample: true },
  { id: "s3", title: "팀 넘버 단체 티셔츠", description: "단체 유니폼 번호 인쇄 (테스트 이미지)", category: "단체복", image: "/images/sample/portfolio-03.svg", isSample: true },
  { id: "s4", title: "스트라이프 블랙 티셔츠", description: "기업 행사용 티셔츠 인쇄 (테스트 이미지)", category: "기업 의류", image: "/images/sample/portfolio-04.svg", isSample: true },
  { id: "s5", title: "선셋 일러스트 티셔츠", description: "컬러 일러스트 개인 커스텀 인쇄 (테스트 이미지)", category: "개인 커스텀", image: "/images/sample/portfolio-05.svg", isSample: true },
  { id: "s6", title: "웨이브 라인 티셔츠", description: "기업 프로모션 티셔츠 인쇄 (테스트 이미지)", category: "기업 의류", image: "/images/sample/portfolio-06.svg", isSample: true },
  { id: "s7", title: "체커 패턴 단체 티셔츠", description: "동호회 단체복 인쇄 (테스트 이미지)", category: "단체복", image: "/images/sample/portfolio-07.svg", isSample: true },
  { id: "s8", title: "기념 배지 티셔츠", description: "기념일 개인 커스텀 인쇄 (테스트 이미지)", category: "개인 커스텀", image: "/images/sample/portfolio-08.svg", isSample: true },
];

export const HAS_SAMPLE_PORTFOLIO = PORTFOLIO_ITEMS.some((item) => item.isSample);
