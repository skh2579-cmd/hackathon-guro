import type { PrintSide, ShirtColor, ShirtType } from "@/constants/design-studio";

export type { PrintSide, ShirtColor, ShirtType };

/**
 * 면 위에 배치된 이미지 1개.
 * 좌표는 캔버스 기준 0~1 비율 (spec §6.8). x/y 는 이미지 **중심점**, width/height 는 회전 전 크기.
 * rotation 은 도(degree), 0 이상 360 미만.
 */
export type DesignImage = {
  asset_id: string;
  /** 서버 업로드 후 파일 경로. 브라우저 임시 저장 단계(PHASE 3)에서는 null */
  image_url: string | null;
  original_filename: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};

/** 한 면(앞/뒤)의 디자인. images 순서 = 쌓임 순서 (뒤 → 앞) */
export type SideDesign = {
  images: DesignImage[];
};

/** 디자인 JSON (spec §6.8 확장: 면마다 여러 이미지) */
export type DesignData = {
  design_id: string;
  shirt_type: ShirtType;
  shirt_color: ShirtColor;
  canvas_version: number;
  front: SideDesign;
  back: SideDesign;
};

/** 업로드된 원본 이미지 (spec §6.9 고객 원본 이미지) */
export type DesignAsset = {
  id: string;
  blob: Blob;
  original_filename: string;
  /** 저장용 안전한 파일명 (spec §6.5) */
  safe_filename: string;
  mime_type: string;
  file_size: number;
  width: number;
  height: number;
};

/** 저장된 디자인 레코드 */
export type SavedDesign = {
  design: DesignData;
  front_preview: Blob | null;
  back_preview: Blob | null;
  created_at: string;
  updated_at: string;
};
