// 인쇄 가능 영역 계산 (spec §6.7). Fabric 과 무관한 순수 함수 — 단위 테스트 대상.

import type { NormalizedRect } from "@/constants/design-studio";

/** 축 정렬 사각형 (픽셀, 논리 좌표계) */
export type Box = { left: number; top: number; width: number; height: number };

export type Size = { width: number; height: number };

/** 경계 비교 허용 오차 (부동소수점 누적 오차 대비) */
const EPSILON = 0.5;

export function areaToBox(rect: NormalizedRect, base: Size): Box {
  return {
    left: rect.left * base.width,
    top: rect.top * base.height,
    width: rect.width * base.width,
    height: rect.height * base.height,
  };
}

/** 중심 (cx, cy), 크기 w×h 를 angleDeg 만큼 회전했을 때의 실제 외곽 경계 */
export function rotatedBounds(cx: number, cy: number, w: number, h: number, angleDeg: number): Box {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const bw = w * cos + h * sin;
  const bh = w * sin + h * cos;
  return { left: cx - bw / 2, top: cy - bh / 2, width: bw, height: bh };
}

export function isBoxInside(box: Box, area: Box, epsilon = EPSILON): boolean {
  return (
    box.left >= area.left - epsilon &&
    box.top >= area.top - epsilon &&
    box.left + box.width <= area.left + area.width + epsilon &&
    box.top + box.height <= area.top + area.height + epsilon
  );
}

/**
 * box 를 area 안으로 넣기 위해 이동해야 하는 거리.
 * box 가 area 보다 큰 축은 중심을 맞춘다 (그 경우 isBoxInside 는 여전히 false).
 */
export function clampOffset(box: Box, area: Box): { dx: number; dy: number } {
  return {
    dx: axisOffset(box.left, box.width, area.left, area.width),
    dy: axisOffset(box.top, box.height, area.top, area.height),
  };
}

function axisOffset(start: number, size: number, areaStart: number, areaSize: number): number {
  if (size > areaSize) return areaStart + areaSize / 2 - (start + size / 2);
  if (start < areaStart) return areaStart - start;
  const end = start + size;
  const areaEnd = areaStart + areaSize;
  if (end > areaEnd) return areaEnd - end;
  return 0;
}

/** 원본 이미지를 영역의 ratio 비율 안에 들어가도록 하는 배율 (확대는 하지 않음) */
export function fitScale(image: Size, area: Size, ratio = 0.7): number {
  if (image.width <= 0 || image.height <= 0) return 1;
  const scale = Math.min((area.width * ratio) / image.width, (area.height * ratio) / image.height);
  return Math.min(scale, 1);
}

/** 회전 상태 그대로 영역 안에 들어가는 최대 배율 (현재 배율 대비 계수, 1 이하) */
export function maxFitFactor(w: number, h: number, angleDeg: number, area: Size): number {
  const b = rotatedBounds(0, 0, w, h, angleDeg);
  if (b.width <= 0 || b.height <= 0) return 1;
  return Math.min(1, area.width / b.width, area.height / b.height);
}
