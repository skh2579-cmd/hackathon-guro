// 회사·서비스 소개 콘텐츠 (spec §1, §5.3, §5.4, §5.6 기준)

export const CAPACITY = {
  white: "약 1,000장",
  colored: "약 500장",
} as const;

export const DTG_MACHINE = {
  maker: "한양씨엔씨",
  model: "CHEETAH",
} as const;

export type Strength = { title: string; description: string; comingSoon?: boolean };

// spec §1.4 핵심 경쟁력 (생산량은 §1.2 기준, DTG 단일)
export const STRENGTHS: readonly Strength[] = [
  {
    title: "DTG 전문 인쇄 설비",
    description: `${DTG_MACHINE.maker}에서 개발한 DTG 프린터 ${DTG_MACHINE.model}로 작업합니다.`,
  },
  {
    title: "1장부터 소량 프린팅",
    description: "판 제작 없이 인쇄하는 DTG 방식이라 1장부터 주문할 수 있습니다.",
  },
  {
    title: "하루 대량 생산 대응",
    description: `흰색 의류 하루 ${CAPACITY.white}, 유색 의류 하루 ${CAPACITY.colored}까지 생산할 수 있습니다.`,
  },
  {
    title: "고객 완제품 인쇄 전문",
    description: "고객이 보내주신 완제품·재단물 의류에 인쇄 작업만 진행합니다.",
  },
  {
    title: "소량부터 대량까지",
    description: "개인 커스텀 1장부터 단체·기업 대량 주문까지 같은 품질로 작업합니다.",
  },
  {
    title: "온라인 디자인 미리보기",
    description: "티셔츠에 직접 이미지를 배치해 보고 견적을 요청할 수 있습니다.",
    comingSoon: true,
  },
];

export type Service = { title: string; description: string };

// spec §5.4
export const SERVICES: readonly Service[] = [
  { title: "소량 의류 프린팅", description: "1장부터 가능한 소량 인쇄. 샘플 제작과 테스트 인쇄에 적합합니다." },
  { title: "대량 의류 프린팅", description: "흰색 하루 약 1,000장, 유색 하루 약 500장 규모의 생산에 대응합니다." },
  { title: "단체복 프린팅", description: "동호회, 학교, 행사, 팀 유니폼 등 단체 의류를 인쇄합니다." },
  { title: "기업 의류 프린팅", description: "기업 로고 유니폼, 행사·프로모션용 의류를 인쇄합니다." },
  { title: "브랜드 의류 프린팅", description: "의류 브랜드의 시즌 제품과 굿즈를 생산 일정에 맞춰 인쇄합니다." },
  { title: "개인 커스텀 프린팅", description: "선물, 기념일, 개인 소장용 나만의 디자인을 인쇄합니다." },
];

// spec §5.4 사업 방식 안내
export const BUSINESS_FLOW: readonly { step: string; title: string; description: string }[] = [
  { step: "01", title: "의류 준비", description: "인쇄할 완제품 의류 또는 재단물을 준비합니다." },
  { step: "02", title: "의류·디자인 전달", description: "의류와 디자인 파일을 투앤아트로 보내주세요." },
  { step: "03", title: "DTG 인쇄", description: "확정된 위치와 크기로 인쇄 작업을 진행합니다." },
  { step: "04", title: "검수 후 출고", description: "품질 검수를 마친 뒤 출고합니다." },
];

export type ProcessStep = { title: string; description: string };

// spec §5.6 제작 과정
export const PROCESS_STEPS: readonly ProcessStep[] = [
  { title: "견적 문의", description: "온라인 견적 문의 또는 전화로 작업 내용을 알려주세요." },
  { title: "의류 및 디자인 확인", description: "의류 종류·원단과 디자인 파일을 확인합니다." },
  { title: "인쇄 방식 협의", description: "인쇄 위치, 크기, 색상 등 세부 사항을 협의합니다." },
  { title: "견적 확정", description: "수량과 작업 조건에 맞는 최종 견적을 안내합니다." },
  { title: "주문 확정", description: "견적 승인 후 주문을 확정하고 일정을 잡습니다." },
  { title: "인쇄 작업", description: "DTG 장비로 인쇄 작업을 진행합니다." },
  { title: "품질 검수", description: "인쇄 상태와 위치를 한 장씩 검수합니다." },
  { title: "출고", description: "검수가 끝난 제품을 포장해 출고합니다." },
];

// spec §5.3 DTG PRINT
export const DTG = {
  summary:
    "DTG(Direct To Garment)는 잉크젯 방식으로 의류에 잉크를 직접 분사해 인쇄하는 방식입니다. 판을 만들지 않아 1장부터 바로 인쇄할 수 있습니다.",
  features: [
    { title: "의류에 직접 인쇄", description: "필름이나 판 없이 의류 원단 위에 바로 잉크를 인쇄합니다." },
    { title: "세밀한 그래픽 표현", description: "얇은 선, 작은 글자, 사진 같은 복잡한 이미지도 세밀하게 표현합니다." },
    { title: "풍부한 컬러 표현", description: "색상 수에 제한 없이 그라데이션과 다양한 색을 그대로 인쇄합니다." },
    { title: "1장부터 인쇄", description: "판 제작 비용이 없어 소량·다품종 작업에 유리합니다." },
  ],
  suitableFor: [
    "사진, 일러스트처럼 색이 많은 디자인",
    "그라데이션이 들어간 그래픽",
    "1장부터 수십 장 단위의 소량 작업",
    "디자인이 여러 종류인 다품종 작업",
    "개인 커스텀, 샘플 제작",
  ],
  notice:
    "인쇄 가능 여부와 결과물은 실제 의류의 원단, 소재 혼용률, 색상, 디자인 조건에 따라 달라질 수 있습니다. 작업 전 의류와 디자인을 확인한 뒤 안내해 드립니다.",
} as const;
