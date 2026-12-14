import { describe, expect, it } from "vitest";
import { ValidationError } from "./common";
import { formatAddress, hasShippingAddress, parseShipping } from "./shipping";

const full = { deliveryMethod: "parcel" as const, recipientName: "홍길동", recipientPhone: "010-1234-5678", postalCode: "02719", address: "서울 성북구 정릉로 307", addressDetail: "B201호", deliveryMemo: "부재 시 경비실" };

describe("받는 방법 · 배송지", () => {
  it("견적: 택배 배송지는 비워도 됨", () => {
    expect(parseShipping({ deliveryMethod: "parcel" }, { complete: false })).toMatchObject({ deliveryMethod: "parcel", address: null, recipientName: null });
  });

  it("주문: 택배는 받는 분·연락처·우편번호·주소 필수", () => {
    expect(() => parseShipping({ deliveryMethod: "parcel" }, { complete: true })).toThrow(ValidationError);
    expect(() => parseShipping({ ...full, recipientPhone: "" }, { complete: true })).toThrow("받는 분 연락처");
    expect(() => parseShipping({ ...full, address: "" }, { complete: true })).toThrow("주소");
    expect(parseShipping(full, { complete: true })).toEqual(full);
  });

  it("입력한 값은 형식 검사 (견적에서도)", () => {
    expect(() => parseShipping({ ...full, recipientPhone: "12345" }, { complete: false })).toThrow("연락처 형식");
    expect(() => parseShipping({ ...full, postalCode: "1234" }, { complete: false })).toThrow("우편번호");
    expect(() => parseShipping({ deliveryMethod: "parcel", postalCode: "02719" }, { complete: false })).toThrow("주소");
  });

  it("방문 수령은 주소를 지우고 메모만 남김", () => {
    expect(parseShipping({ ...full, deliveryMethod: "pickup" }, { complete: true })).toEqual({
      deliveryMethod: "pickup",
      recipientName: null,
      recipientPhone: null,
      postalCode: null,
      address: null,
      addressDetail: null,
      deliveryMemo: "부재 시 경비실",
    });
  });

  it("알 수 없는 받는 방법 거부", () => {
    expect(() => parseShipping({ deliveryMethod: "drone" as never }, { complete: false })).toThrow(ValidationError);
  });

  it("배송 가능 여부 · 한 줄 주소", () => {
    expect(hasShippingAddress(full)).toBe(true);
    expect(hasShippingAddress({ ...full, address: null })).toBe(false);
    expect(hasShippingAddress({ deliveryMethod: "pickup", recipientName: null, recipientPhone: null, address: null })).toBe(true);
    expect(formatAddress(full)).toBe("(02719) 서울 성북구 정릉로 307 B201호");
    expect(formatAddress({ postalCode: null, address: null, addressDetail: null })).toBe("-");
  });
});
