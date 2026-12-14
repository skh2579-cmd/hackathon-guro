"use client";
// 받는 방법·배송지 입력 (견적 폼, 마이페이지 주문, 관리자 주문 공통)
// 주소 검색: 다음(카카오) 우편번호 서비스 — 무료, 키 필요 없음. 버튼을 누를 때 스크립트를 불러온다.

import { Field, TextInput } from "@/components/common/form";
import { DELIVERY_METHOD_LABELS } from "@/constants/statuses";
import type { DeliveryMethod } from "@/generated/prisma/enums";
import type { ShippingValue } from "@/lib/validations/shipping";

export type { ShippingValue };

const POSTCODE_SCRIPT = "https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";

type PostcodeResult = { zonecode: string; roadAddress: string; jibunAddress: string; userSelectedType: "R" | "J"; buildingName: string; apartment: "Y" | "N" };
type PostcodeApi = { Postcode: new (opts: { oncomplete: (data: PostcodeResult) => void }) => { open: () => void } };

let loading: Promise<PostcodeApi> | null = null;
function loadPostcode(): Promise<PostcodeApi> {
  const w = window as unknown as { daum?: PostcodeApi };
  if (w.daum?.Postcode) return Promise.resolve(w.daum);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = POSTCODE_SCRIPT;
    script.async = true;
    script.onload = () => (w.daum?.Postcode ? resolve(w.daum) : reject(new Error("주소 검색을 불러오지 못했습니다.")));
    script.onerror = () => {
      loading = null;
      reject(new Error("주소 검색을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export function ShippingFields({
  idPrefix,
  value,
  onChange,
  pickupAddress,
  optional = false,
  sameAsOrderer,
}: {
  idPrefix: string;
  value: ShippingValue;
  onChange: (v: ShippingValue) => void;
  /** 방문 수령 장소 안내 */
  pickupAddress?: string | null;
  /** 견적처럼 비워도 되는 경우 */
  optional?: boolean;
  /** "주문자 정보와 같음" — 체크하면 받는 분 칸을 숨기고 주문자 이름·연락처를 쓴다 (견적 폼) */
  sameAsOrderer?: { checked: boolean; onChange: (v: boolean) => void };
}) {
  const id = (k: string) => `${idPrefix}-${k}`;
  const set = (k: keyof ShippingValue) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [k]: e.target.value });

  const searchAddress = async () => {
    try {
      const daum = await loadPostcode();
      new daum.Postcode({
        oncomplete: (data) => {
          const base = data.userSelectedType === "J" && data.jibunAddress ? data.jibunAddress : data.roadAddress;
          const building = data.buildingName && data.apartment === "Y" ? ` (${data.buildingName})` : "";
          onChange({ ...value, postalCode: data.zonecode, address: `${base}${building}` });
          setTimeout(() => document.getElementById(id("detail"))?.focus(), 0);
        },
      }).open();
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "주소 검색을 불러오지 못했습니다.");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div role="radiogroup" aria-label="받는 방법" className="flex flex-wrap gap-2">
        {(Object.keys(DELIVERY_METHOD_LABELS) as DeliveryMethod[]).map((m) => (
          <label
            key={m}
            className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm ${value.deliveryMethod === m ? "border-primary bg-primary text-secondary" : "border-primary/15 bg-secondary text-primary"}`}
          >
            <input type="radio" name={id("method")} value={m} checked={value.deliveryMethod === m} onChange={() => onChange({ ...value, deliveryMethod: m })} className="sr-only" />
            {DELIVERY_METHOD_LABELS[m]}
          </label>
        ))}
      </div>

      {value.deliveryMethod === "pickup" ? (
        <p className="rounded-2xl bg-secondary px-4 py-3 text-sm text-sub">
          제작이 끝나면 연락드립니다. 방문 수령 장소{pickupAddress ? `: ${pickupAddress}` : "는 안내해 드립니다."}
        </p>
      ) : (
        <>
          {optional && <p className="-mt-1 text-sm text-sub">지금 모르시면 비워 두세요. 주문이 확정된 뒤 알려 주셔도 됩니다.</p>}
          {sameAsOrderer && (
            <label htmlFor={id("same")} className="flex cursor-pointer items-center gap-2.5 text-sm text-primary">
              <input id={id("same")} type="checkbox" checked={sameAsOrderer.checked} onChange={(e) => sameAsOrderer.onChange(e.target.checked)} className="h-4 w-4 accent-[#22211e]" />
              받는 분이 위 담당자와 같습니다
            </label>
          )}
          {!sameAsOrderer?.checked && (
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="받는 분" htmlFor={id("name")} required={!optional}>
                <TextInput id={id("name")} value={value.recipientName} onChange={set("recipientName")} maxLength={50} />
              </Field>
              <Field label="받는 분 연락처" htmlFor={id("phone")} required={!optional}>
                <TextInput id={id("phone")} type="tel" placeholder="010-0000-0000" value={value.recipientPhone} onChange={set("recipientPhone")} maxLength={20} />
              </Field>
            </div>
          )}
          <Field label="배송지 주소" htmlFor={id("postal")} required={!optional}>
            <div className="flex gap-2">
              <TextInput id={id("postal")} value={value.postalCode} readOnly placeholder="우편번호" className="max-w-[140px]" onClick={() => void searchAddress()} />
              <button type="button" onClick={() => void searchAddress()} className="h-12 shrink-0 rounded-full border border-primary px-5 text-sm font-medium text-primary hover:bg-primary hover:text-secondary">
                주소 검색
              </button>
            </div>
            <TextInput id={id("address")} aria-label="기본 주소" value={value.address} readOnly placeholder="주소 검색을 눌러 주세요" onClick={() => void searchAddress()} />
            <TextInput id={id("detail")} aria-label="상세 주소" value={value.addressDetail} onChange={set("addressDetail")} placeholder="상세 주소 (동·호수 등)" maxLength={100} />
          </Field>
        </>
      )}
      <Field label="배송 메모" htmlFor={id("memo")} hint="예: 부재 시 경비실, 평일 오후 수령 가능">
        <TextInput id={id("memo")} value={value.deliveryMemo} onChange={set("deliveryMemo")} maxLength={200} />
      </Field>
    </div>
  );
}
