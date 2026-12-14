// 받는 방법·배송지 검증 — 견적(선택 입력), 주문(고객·관리자 수정) 공통
import type { DeliveryMethod } from "@/generated/prisma/enums";
import { optionalText, requireOneOf, ValidationError } from "./common";

export const DELIVERY_METHODS: DeliveryMethod[] = ["parcel", "pickup"];

export type ShippingInput = {
  deliveryMethod: DeliveryMethod;
  recipientName?: string | null;
  recipientPhone?: string | null;
  postalCode?: string | null;
  address?: string | null;
  addressDetail?: string | null;
  deliveryMemo?: string | null;
};

export type ShippingData = {
  deliveryMethod: DeliveryMethod;
  recipientName: string | null;
  recipientPhone: string | null;
  postalCode: string | null;
  address: string | null;
  addressDetail: string | null;
  deliveryMemo: string | null;
};

const phoneOk = (v: string) => /^0\d{8,10}$/.test(v.replace(/[\s-]/g, ""));

/**
 * 받는 방법·배송지 정리.
 * - 방문 수령: 주소 칸은 비운다 (메모만 유지)
 * - 택배 + complete: 받는 분·연락처·우편번호·주소 모두 필요 (주문)
 * - 택배 + !complete: 비워도 되지만, 입력한 값은 형식 검사 (견적 — 나중에 알려줘도 됨)
 */
export function parseShipping(input: ShippingInput, opts: { complete: boolean }): ShippingData {
  const deliveryMethod = requireOneOf(input.deliveryMethod, DELIVERY_METHODS, "받는 방법");
  const deliveryMemo = optionalText(input.deliveryMemo, 200);
  if (deliveryMethod === "pickup") {
    return { deliveryMethod, recipientName: null, recipientPhone: null, postalCode: null, address: null, addressDetail: null, deliveryMemo };
  }
  const data: ShippingData = {
    deliveryMethod,
    recipientName: optionalText(input.recipientName, 50),
    recipientPhone: optionalText(input.recipientPhone, 20),
    postalCode: optionalText(input.postalCode, 10),
    address: optionalText(input.address, 200),
    addressDetail: optionalText(input.addressDetail, 100),
    deliveryMemo,
  };
  if (opts.complete) {
    if (!data.recipientName) throw new ValidationError("받는 분 이름을 입력해 주세요.");
    if (!data.recipientPhone) throw new ValidationError("받는 분 연락처를 입력해 주세요.");
    if (!data.postalCode || !data.address) throw new ValidationError("주소 검색으로 배송지 주소를 입력해 주세요.");
  }
  if (data.recipientPhone && !phoneOk(data.recipientPhone)) throw new ValidationError("받는 분 연락처 형식이 올바르지 않습니다.");
  if (data.postalCode && !/^\d{5}$/.test(data.postalCode)) throw new ValidationError("우편번호는 숫자 5자리입니다.");
  if (data.postalCode && !data.address) throw new ValidationError("주소 검색으로 배송지 주소를 입력해 주세요.");
  return data;
}

/** 택배로 보낼 수 있을 만큼 배송지가 채워졌는지 */
export function hasShippingAddress(s: { deliveryMethod: DeliveryMethod; recipientName: string | null; recipientPhone: string | null; address: string | null }): boolean {
  return s.deliveryMethod === "pickup" || !!(s.recipientName && s.recipientPhone && s.address);
}

/** 한 줄 배송지 — "(02719) 서울 성북구 정릉로 307 B201호" */
export function formatAddress(s: { postalCode: string | null; address: string | null; addressDetail: string | null }): string {
  if (!s.address) return "-";
  return [s.postalCode ? `(${s.postalCode})` : "", s.address, s.addressDetail ?? ""].filter(Boolean).join(" ");
}

/** 폼 입력값 (빈 칸은 "") — 입력 컴포넌트와 서버 화면이 함께 쓴다 */
export type ShippingValue = {
  deliveryMethod: DeliveryMethod;
  recipientName: string;
  recipientPhone: string;
  postalCode: string;
  address: string;
  addressDetail: string;
  deliveryMemo: string;
};

type NullableShipping = { deliveryMethod: DeliveryMethod } & { [K in Exclude<keyof ShippingValue, "deliveryMethod">]: string | null };

export const toShippingValue = (s: NullableShipping): ShippingValue => ({
  deliveryMethod: s.deliveryMethod,
  recipientName: s.recipientName ?? "",
  recipientPhone: s.recipientPhone ?? "",
  postalCode: s.postalCode ?? "",
  address: s.address ?? "",
  addressDetail: s.addressDetail ?? "",
  deliveryMemo: s.deliveryMemo ?? "",
});
