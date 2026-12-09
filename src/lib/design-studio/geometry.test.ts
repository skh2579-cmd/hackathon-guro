import { describe, expect, it } from "vitest";
import { areaToBox, clampOffset, fitScale, isBoxInside, maxFitFactor, rotatedBounds } from "./geometry";

const area = { left: 100, top: 100, width: 200, height: 300 };

describe("rotatedBounds", () => {
  it("회전이 없으면 원래 크기", () => {
    expect(rotatedBounds(50, 50, 40, 20, 0)).toEqual({ left: 30, top: 40, width: 40, height: 20 });
  });
  it("90도 회전하면 가로·세로가 바뀜", () => {
    const b = rotatedBounds(50, 50, 40, 20, 90);
    expect(b.width).toBeCloseTo(20);
    expect(b.height).toBeCloseTo(40);
  });
  it("45도 회전한 정사각형은 대각선 길이만큼 커짐", () => {
    const b = rotatedBounds(0, 0, 100, 100, 45);
    expect(b.width).toBeCloseTo(100 * Math.SQRT2);
    expect(b.height).toBeCloseTo(100 * Math.SQRT2);
  });
});

describe("isBoxInside", () => {
  it("영역 안", () => expect(isBoxInside({ left: 120, top: 120, width: 50, height: 50 }, area)).toBe(true));
  it("경계에 딱 맞으면 안쪽", () => expect(isBoxInside(area, area)).toBe(true));
  it("오른쪽으로 벗어남", () => expect(isBoxInside({ left: 260, top: 120, width: 50, height: 50 }, area)).toBe(false));
  it("45도 회전으로 모서리가 벗어남", () => {
    // 영역 너비 200 에 꽉 찬 200x200 정사각형을 회전하면 벗어난다
    expect(isBoxInside(rotatedBounds(200, 250, 200, 200, 0), area)).toBe(true);
    expect(isBoxInside(rotatedBounds(200, 250, 200, 200, 45), area)).toBe(false);
  });
});

describe("clampOffset", () => {
  it("안쪽이면 이동 없음", () => {
    expect(clampOffset({ left: 120, top: 120, width: 50, height: 50 }, area)).toEqual({ dx: 0, dy: 0 });
  });
  it("왼쪽·위로 벗어나면 안쪽으로", () => {
    expect(clampOffset({ left: 80, top: 50, width: 50, height: 50 }, area)).toEqual({ dx: 20, dy: 50 });
  });
  it("오른쪽·아래로 벗어나면 안쪽으로", () => {
    expect(clampOffset({ left: 280, top: 390, width: 50, height: 50 }, area)).toEqual({ dx: -30, dy: -40 });
  });
  it("영역보다 크면 중심을 맞춤", () => {
    expect(clampOffset({ left: 0, top: 150, width: 400, height: 50 }, area)).toEqual({ dx: 0, dy: 0 });
    expect(clampOffset({ left: 50, top: 150, width: 400, height: 50 }, area).dx).toBe(-50);
  });
});

describe("fitScale / maxFitFactor / areaToBox", () => {
  it("큰 이미지는 영역 비율에 맞게 축소", () => {
    expect(fitScale({ width: 2000, height: 1000 }, { width: 200, height: 300 }, 0.5)).toBeCloseTo(0.05);
  });
  it("작은 이미지는 확대하지 않음", () => {
    expect(fitScale({ width: 10, height: 10 }, { width: 200, height: 300 })).toBe(1);
  });
  it("회전 상태에서 영역에 맞는 최대 배율", () => {
    expect(maxFitFactor(400, 100, 0, { width: 200, height: 300 })).toBeCloseTo(0.5);
    expect(maxFitFactor(100, 100, 0, { width: 200, height: 300 })).toBe(1);
  });
  it("비율 영역 → 픽셀", () => {
    expect(areaToBox({ left: 0.5, top: 0.25, width: 0.1, height: 0.5 }, { width: 600, height: 700 })).toEqual({
      left: 300, top: 175, width: 60, height: 350,
    });
  });
});
