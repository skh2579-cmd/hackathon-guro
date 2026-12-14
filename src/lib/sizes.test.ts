import { describe, expect, it } from "vitest";
import { ValidationError } from "./validations/common";
import { formatSizes, parseSizeQuantities, readSizeQuantities, sizeEntries, sizeTotal } from "./sizes";

describe("사이즈별 수량", () => {
  it("빈 칸·0 은 빼고, 폼 문자열도 받음 / 표시 순서는 사이즈 순서 (객체 키 순서와 무관)", () => {
    expect(parseSizeQuantities({ XL: "3", S: "5", M: "", L: 0, "110": "2" })).toEqual({ S: 5, XL: 3, "110": 2 });
    // JS 는 숫자 키("90")를 맨 앞에 두지만 표시는 XS → 3XL → 90
    expect(sizeEntries(parseSizeQuantities({ "3XL": 1, XS: 2, "90": 3 }))).toEqual([
      ["XS", 2],
      ["3XL", 1],
      ["90", 3],
    ]);
  });

  it("하나도 없으면 null (사이즈 미정)", () => {
    expect(parseSizeQuantities({})).toBeNull();
    expect(parseSizeQuantities({ S: "", M: "0" })).toBeNull();
    expect(parseSizeQuantities(undefined)).toBeNull();
  });

  it("잘못된 사이즈·수량 거부", () => {
    expect(() => parseSizeQuantities({ XXXXL: 1 })).toThrow(ValidationError);
    expect(() => parseSizeQuantities({ S: -1 })).toThrow("S 수량");
    expect(() => parseSizeQuantities({ M: "1.5" })).toThrow(ValidationError);
    expect(() => parseSizeQuantities({ L: 100_001 })).toThrow(ValidationError);
    expect(() => parseSizeQuantities(["S"])).toThrow(ValidationError);
  });

  it("합계·표시, DB 의 이상한 값은 무시", () => {
    const s = parseSizeQuantities({ S: 5, M: 10, "110": 3 });
    expect(sizeTotal(s)).toBe(18);
    expect(sizeTotal(null)).toBe(0);
    expect(formatSizes(s)).toBe("S 5 · M 10 · 110(아동) 3");
    expect(formatSizes(null)).toBe("");
    expect(readSizeQuantities({ BAD: 1 })).toBeNull();
    expect(formatSizes("문자열")).toBe("");
  });
});
