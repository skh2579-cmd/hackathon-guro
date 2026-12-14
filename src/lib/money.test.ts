import { describe, expect, it } from "vitest";
import { amountToKorean, parseVatMode, splitVat, sumVat } from "./money";

describe("한글 금액", () => {
  it.each([
    [0, "영"],
    [7, "칠"],
    [10, "일십"],
    [4000, "사천"],
    [10000, "일만"],
    [300000, "삼십만"],
    [1234567, "일백이십삼만사천오백육십칠"],
    [100000000, "일억"],
    [1000500000, "일십억오십만"],
  ])("%d → %s", (n, s) => {
    expect(amountToKorean(n)).toBe(s);
  });

  it("음수·소수 거부", () => {
    expect(() => amountToKorean(-1)).toThrow();
    expect(() => amountToKorean(1.5)).toThrow();
  });
});

describe("부가세", () => {
  it("포함: 합계 = 금액, 공급가액 + 세액 = 합계", () => {
    expect(splitVat(110000, "included")).toEqual({ supply: 100000, tax: 10000, total: 110000 });
    const odd = splitVat(300000, "included");
    expect(odd).toEqual({ supply: 272727, tax: 27273, total: 300000 });
  });

  it("별도: 공급가액 = 금액, 세액 10% 추가", () => {
    expect(splitVat(300000, "excluded")).toEqual({ supply: 300000, tax: 30000, total: 330000 });
  });

  it("표시 안 함, 여러 줄 합계, 잘못된 값은 포함으로", () => {
    expect(splitVat(4000, "none")).toEqual({ supply: 4000, tax: null, total: 4000 });
    expect(sumVat([splitVat(110000, "included"), splitVat(220000, "included")])).toEqual({ supply: 300000, tax: 30000, total: 330000 });
    expect(sumVat([splitVat(1000, "none")]).tax).toBeNull();
    expect(parseVatMode("excluded")).toBe("excluded");
    expect(parseVatMode("hack")).toBe("included");
  });
});
