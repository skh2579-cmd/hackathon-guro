import { describe, expect, it } from "vitest";
import { CANVAS_BASE } from "@/constants/design-studio";
import { createEmptyDesign, fromNormalized, normalizeAngle, parseDesignData, toNormalized } from "./serialize";

describe("좌표 정규화", () => {
  it("저장 후 복원하면 위치·크기·회전이 같다 (PHASE 3 완료 기준)", () => {
    const placement = { cx: 312.4, cy: 251.7, width: 140.25, height: 96.5, angle: 33.3 };
    const restored = fromNormalized(toNormalized(placement, CANVAS_BASE), CANVAS_BASE);
    expect(restored.cx).toBeCloseTo(placement.cx, 2);
    expect(restored.cy).toBeCloseTo(placement.cy, 2);
    expect(restored.width).toBeCloseTo(placement.width, 2);
    expect(restored.height).toBeCloseTo(placement.height, 2);
    expect(restored.angle).toBeCloseTo(placement.angle, 2);
  });
  it("캔버스 크기가 달라도 비율이 유지된다", () => {
    const n = toNormalized({ cx: 300, cy: 350, width: 60, height: 70, angle: 0 }, CANVAS_BASE);
    expect(n).toMatchObject({ x: 0.5, y: 0.5, width: 0.1, height: 0.1 });
    const big = fromNormalized({ ...n }, { width: 1200, height: 1400 });
    expect(big).toMatchObject({ cx: 600, cy: 700, width: 120, height: 140 });
  });
  it("각도는 0~360 으로 정규화", () => {
    expect(normalizeAngle(-90)).toBe(270);
    expect(normalizeAngle(450)).toBe(90);
    expect(normalizeAngle(360)).toBe(0);
  });
});

describe("parseDesignData", () => {
  const valid = {
    ...createEmptyDesign("local-1", "basic_tshirt", "black"),
    front: {
      images: [
        { asset_id: "a1", image_url: null, original_filename: "logo.png", x: 0.5, y: 0.3, width: 0.25, height: 0.2, rotation: 15 },
      ],
    },
  };

  it("올바른 데이터는 그대로 통과", () => {
    expect(parseDesignData(JSON.parse(JSON.stringify(valid)))).toEqual(valid);
  });
  it("앞면과 뒷면은 독립 데이터", () => {
    const parsed = parseDesignData(valid);
    expect(parsed?.front.images).toHaveLength(1);
    expect(parsed?.back.images).toHaveLength(0);
  });
  it.each([
    ["null", null],
    ["알 수 없는 색상", { ...valid, shirt_color: "red" }],
    ["알 수 없는 의류", { ...valid, shirt_type: "hoodie" }],
    ["버전 불일치", { ...valid, canvas_version: 99 }],
    ["좌표 범위 초과", { ...valid, front: { images: [{ ...valid.front.images[0], x: 1.5 }] } }],
    ["숫자가 아닌 좌표", { ...valid, front: { images: [{ ...valid.front.images[0], y: "0.3" }] } }],
    ["asset_id 누락", { ...valid, front: { images: [{ ...valid.front.images[0], asset_id: "" }] } }],
    ["images 배열 아님", { ...valid, back: { images: null } }],
  ])("손상된 데이터 거부: %s", (_, raw) => {
    expect(parseDesignData(raw)).toBeNull();
  });
});
