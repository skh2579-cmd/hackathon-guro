// DESIGN STUDIO 설정 (spec §6). 의류 종류·색상·인쇄 면은 여기에만 추가하면 확장된다.

/** 편집 캔버스의 논리 좌표계. 화면 크기와 무관하게 이 좌표 기준으로 계산하고, 표시할 때만 zoom 한다. */
export const CANVAS_BASE = { width: 600, height: 700 } as const;

/** 디자인 JSON 스키마 버전 (spec §6.8 canvas_version) */
export const CANVAS_VERSION = 1;

export const PRINT_SIDES = [
  { id: "front", label: "FRONT", labelKo: "앞면" },
  { id: "back", label: "BACK", labelKo: "뒷면" },
] as const;
export type PrintSide = (typeof PRINT_SIDES)[number]["id"];

export const SHIRT_COLORS = [
  { id: "white", label: "White", swatch: "#ffffff" },
  { id: "black", label: "Black", swatch: "#1d1d1d" },
] as const;
export type ShirtColor = (typeof SHIRT_COLORS)[number]["id"];

/** 캔버스 기준 0~1 비율 사각형 (left/top 기준) */
export type NormalizedRect = { left: number; top: number; width: number; height: number };

type ShirtTypeConfig = {
  label: string;
  /** 인쇄 가능 영역 — 티셔츠 이미지와 별도 좌표로 관리 (spec §6.7) */
  printAreas: Record<PrintSide, NormalizedRect>;
};

export const SHIRT_TYPES = {
  basic_tshirt: {
    label: "기본 반팔 티셔츠",
    printAreas: {
      front: { left: 0.32, top: 0.24, width: 0.36, height: 0.44 },
      back: { left: 0.32, top: 0.2, width: 0.36, height: 0.5 },
    },
  },
} as const satisfies Record<string, ShirtTypeConfig>;
export type ShirtType = keyof typeof SHIRT_TYPES;

export const DEFAULT_SHIRT_TYPE: ShirtType = "basic_tshirt";
export const DEFAULT_SHIRT_COLOR: ShirtColor = "white";

export function mockupUrl(type: ShirtType, side: PrintSide, color: ShirtColor) {
  return `/mockups/${type}-${side}-${color}.svg`;
}

/** 캔버스 배경색 (목업 바깥 영역) */
export const CANVAS_BACKGROUND = "#f1f0ed";

// spec §6.5 업로드 조건
export const UPLOAD_LIMITS = {
  maxBytes: 15 * 1024 * 1024,
  minDimension: 100,
  maxDimension: 8000,
  maxImagesPerSide: 10,
} as const;

export const ALLOWED_IMAGE_TYPES = {
  "image/png": ["png"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/webp": ["webp"],
} as const;
export type AllowedMimeType = keyof typeof ALLOWED_IMAGE_TYPES;

export const UPLOAD_ACCEPT = ".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp";
