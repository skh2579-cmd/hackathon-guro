"use client";

import Link from "next/link";
import { useState } from "react";
import { submitQuote, type QuoteFormInput } from "@/app/actions/quote";
import { Field, FormMessage, Honeypot, PrivacyConsent, Select, SubmitButton, TextArea, TextInput } from "@/components/common/form";
import { KakaoLinkButton } from "@/components/common/KakaoButton";
import { ShippingFields, type ShippingValue } from "@/components/common/ShippingFields";
import { SizeQuantityInput, sizeInputTotal, type SizeInputValue } from "@/components/common/SizeQuantityInput";
import { QUOTE_PRIVACY } from "@/constants/privacy";
import { CLOTHING_TYPES, PRINT_SIDE_LABELS } from "@/constants/statuses";
import { uploadFile, type UploadedAsset } from "@/lib/upload/client";
import { acceptAttribute, allowedExtensions, checkUploadRequest, MAX_QUOTE_ATTACHMENTS } from "@/lib/validations/upload-policy";

export type QuotePrefill = { companyName: string; contactName: string; phone: string; email: string };
export type DesignOption = { id: string; label: string };

type Props = {
  loggedIn: boolean;
  prefill: QuotePrefill | null;
  designs: DesignOption[];
  initialDesignId: string;
  uploadsEnabled: boolean;
  kakaoUrl: string | null;
  /** 방문 수령 장소 (회사 주소) */
  pickupAddress: string | null;
};

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function QuoteForm({ loggedIn, prefill, designs, initialDesignId, uploadsEnabled, kakaoUrl, pickupAddress }: Props) {
  const [form, setForm] = useState({
    companyName: prefill?.companyName ?? "",
    contactName: prefill?.contactName ?? "",
    phone: prefill?.phone ?? "",
    email: prefill?.email ?? "",
    clothingType: CLOTHING_TYPES[0] as string,
    quantity: "1",
    printSide: "front" as QuoteFormInput["printSide"],
    printSize: "",
    desiredDueDate: "",
    requestContent: "",
    designId: designs.some((d) => d.id === initialDesignId) ? initialDesignId : "",
  });
  const [shipping, setShipping] = useState<ShippingValue>({ deliveryMethod: "parcel", recipientName: "", recipientPhone: "", postalCode: "", address: "", addressDetail: "", deliveryMemo: "" });
  const [sameAsOrderer, setSameAsOrderer] = useState(true);
  const [sizes, setSizes] = useState<SizeInputValue>({});
  const sizeSum = sizeInputTotal(sizes);
  const [attachments, setAttachments] = useState<UploadedAsset[]>([]);
  const [uploading, setUploading] = useState(0);
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [minDate] = useState(() => todayLocal());

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    setError(null);
    const list = Array.from(files).slice(0, MAX_QUOTE_ATTACHMENTS - attachments.length);
    if (files.length > list.length) setError(`첨부 파일은 최대 ${MAX_QUOTE_ATTACHMENTS}개까지 가능합니다.`);
    for (const file of list) {
      const invalid = checkUploadRequest("quote-attachment", file.name, file.size);
      if (invalid) {
        setError(`${file.name}: ${invalid}`);
        continue;
      }
      setUploading((n) => n + 1);
      try {
        const asset = await uploadFile(file, file.name, "quote-attachment");
        setAttachments((a) => [...a, asset]);
      } catch (e) {
        setError(`${file.name}: ${e instanceof Error ? e.message : "업로드하지 못했습니다."}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!consent) return setError("개인정보 수집·이용에 동의해 주세요.");
    if (uploading > 0) return setError("파일 업로드가 끝날 때까지 기다려 주세요.");
    setPending(true);
    // 받는 분이 담당자와 같으면 담당자 이름·연락처를 쓴다 (주소를 입력했을 때만)
    const shippingInput =
      shipping.deliveryMethod === "parcel" && sameAsOrderer && shipping.address ? { ...shipping, recipientName: form.contactName, recipientPhone: form.phone } : shipping;
    const result = await submitQuote({ ...form, quantity: sizeSum > 0 ? String(sizeSum) : form.quantity, sizeQuantities: sizes, shipping: shippingInput, attachmentIds: attachments.map((a) => a.id), privacyConsent: consent, website });
    setPending(false);
    if (!result.ok) return setError(result.error);
    setDone(result.data.quoteNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (done) {
    return (
      <div className="flex flex-col items-start gap-6 rounded-[1.5rem] border border-primary/10 bg-secondary p-8 md:p-12">
        <h2 className="font-display text-4xl text-primary">Thank you.</h2>
        <p className="text-lg font-semibold text-primary">견적 문의가 접수되었습니다.</p>
        <p className="text-base text-sub">
          견적 번호 <strong className="text-lg text-primary" data-testid="quote-number">{done}</strong>
        </p>
        <p className="text-sm leading-relaxed text-sub">내용을 확인한 뒤 입력하신 연락처로 안내해 드리겠습니다. 문의하실 때 견적 번호를 알려주세요.</p>
        <div className="flex flex-wrap gap-3">
          {loggedIn ? (
            <Link href="/mypage/quotes" className="rounded-full inline-flex h-12 items-center bg-primary px-6 text-sm font-medium text-secondary hover:opacity-80">
              내 견적 내역 보기
            </Link>
          ) : (
            <Link href="/signup" className="rounded-full inline-flex h-12 items-center border border-primary px-6 text-sm font-medium text-primary hover:bg-primary hover:text-secondary">
              회원가입하고 내역 관리하기
            </Link>
          )}
          <Link href="/" className="inline-flex h-12 items-center px-4 text-sm text-sub hover:text-primary">
            홈으로
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="relative flex flex-col gap-10" noValidate>
      <Honeypot value={website} onChange={setWebsite} />

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-5 text-lg font-semibold text-primary">고객 정보</legend>
        {!loggedIn && (
          <p className="-mt-2 rounded-2xl bg-secondary px-4 py-3 text-sm text-sub">
            회원가입 없이 문의할 수 있습니다.{" "}
            <Link href="/login?redirect=/quote" className="font-medium text-primary underline-offset-4 hover:underline">
              로그인
            </Link>
            하면 저장한 디자인을 연결하고 내역을 확인할 수 있습니다.
          </p>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="업체명 또는 고객명" htmlFor="q-company">
            <TextInput id="q-company" value={form.companyName} onChange={set("companyName")} maxLength={100} />
          </Field>
          <Field label="담당자명" htmlFor="q-contact" required>
            <TextInput id="q-contact" autoComplete="name" value={form.contactName} onChange={set("contactName")} maxLength={50} />
          </Field>
          <Field label="연락처" htmlFor="q-phone" required>
            <TextInput id="q-phone" type="tel" autoComplete="tel" placeholder="010-0000-0000" value={form.phone} onChange={set("phone")} />
          </Field>
          <Field label="이메일" htmlFor="q-email" required>
            <TextInput id="q-email" type="email" autoComplete="email" value={form.email} onChange={set("email")} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-5 text-lg font-semibold text-primary">작업 정보</legend>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="의류 종류" htmlFor="q-clothing" required>
            <Select id="q-clothing" value={form.clothingType} onChange={set("clothingType")}>
              {CLOTHING_TYPES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="총 수량" htmlFor="q-qty" required hint={sizeSum > 0 ? "아래 사이즈별 수량의 합계입니다." : "최소 1장 · 사이즈를 아직 모르시면 총 수량만 적어 주세요."}>
            <TextInput
              id="q-qty"
              type="number"
              inputMode="numeric"
              min={1}
              max={100000}
              value={sizeSum > 0 ? String(sizeSum) : form.quantity}
              onChange={set("quantity")}
              readOnly={sizeSum > 0}
              className={sizeSum > 0 ? "opacity-70" : ""}
            />
          </Field>
          <Field label="인쇄 방식" htmlFor="q-method">
            <TextInput id="q-method" value="DTG" readOnly disabled />
          </Field>
          <Field label="인쇄 면" htmlFor="q-side" required>
            <Select id="q-side" value={form.printSide} onChange={set("printSide")}>
              {Object.entries(PRINT_SIDE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="인쇄 크기" htmlFor="q-size" hint="예: A4, 가로 25cm">
            <TextInput id="q-size" value={form.printSize} onChange={set("printSize")} maxLength={100} />
          </Field>
          <Field label="희망 납기" htmlFor="q-due">
            <TextInput id="q-due" type="date" min={minDate} value={form.desiredDueDate} onChange={set("desiredDueDate")} />
          </Field>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-primary">
            사이즈별 수량 <span className="font-normal text-sub">(선택)</span>
          </p>
          <SizeQuantityInput idPrefix="q-size" value={sizes} onChange={setSizes} />
        </div>
        <Field label="요청사항" htmlFor="q-content" hint="의류 브랜드·색상 등을 적어주세요.">
          <TextArea id="q-content" value={form.requestContent} onChange={set("requestContent")} maxLength={5000} />
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-5 text-lg font-semibold text-primary">디자인</legend>
        {loggedIn ? (
          <Field
            label="DESIGN STUDIO 디자인 연결"
            htmlFor="q-design"
            hint={
              designs.length === 0 ? (
                <>
                  저장된 디자인이 없습니다.{" "}
                  <Link href="/design-studio" className="text-primary underline-offset-4 hover:underline">
                    DESIGN STUDIO
                  </Link>
                  에서 디자인을 저장하면 연결할 수 있습니다.
                </>
              ) : undefined
            }
          >
            <Select id="q-design" value={form.designId} onChange={set("designId")} disabled={designs.length === 0}>
              <option value="">연결하지 않음</option>
              {designs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <p className="text-sm text-sub">DESIGN STUDIO 디자인 연결은 로그인 후 이용할 수 있습니다.</p>
        )}

        {uploadsEnabled ? (
          <Field
            label="디자인 파일 첨부"
            htmlFor="q-files"
            hint={`${allowedExtensions("quote-attachment").join(", ").toUpperCase()} / 파일당 15MB / 최대 ${MAX_QUOTE_ATTACHMENTS}개`}
          >
            <input
              id="q-files"
              type="file"
              multiple
              accept={acceptAttribute("quote-attachment")}
              disabled={attachments.length >= MAX_QUOTE_ATTACHMENTS}
              onChange={(e) => {
                void onFiles(e.target.files);
                e.target.value = "";
              }}
              className="block w-full rounded-[1.5rem] border border-dashed border-primary/15 bg-secondary px-4 py-4 text-sm text-sub file:mr-4 file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:text-secondary disabled:opacity-50"
            />
            {(attachments.length > 0 || uploading > 0) && (
              <ul className="flex flex-col gap-1.5">
                {attachments.map((a) => (
                  <li key={a.id} className="flex items-center justify-between rounded-xl bg-secondary px-4 py-2 text-sm">
                    <span className="truncate text-primary">{a.originalFilename}</span>
                    <button type="button" onClick={() => setAttachments((list) => list.filter((x) => x.id !== a.id))} className="ml-3 shrink-0 text-xs text-sub hover:text-primary">
                      삭제
                    </button>
                  </li>
                ))}
                {uploading > 0 && <li className="px-4 py-2 text-sm text-sub">업로드 중… ({uploading})</li>}
              </ul>
            )}
          </Field>
        ) : (
          <p className="rounded-2xl bg-secondary px-4 py-3 text-sm text-sub">디자인 파일은 견적 접수 후 이메일 또는 카카오톡으로 보내주세요.</p>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-5 text-lg font-semibold text-primary">받는 방법</legend>
        <ShippingFields idPrefix="q-ship" value={shipping} onChange={setShipping} pickupAddress={pickupAddress} optional sameAsOrderer={{ checked: sameAsOrderer, onChange: setSameAsOrderer }} />
      </fieldset>

      <PrivacyConsent id="q-consent" notice={QUOTE_PRIVACY} checked={consent} onChange={setConsent} />

      {error && <FormMessage type="error">{error}</FormMessage>}
      <SubmitButton pending={pending}>견적 문의 접수</SubmitButton>
      {kakaoUrl && (
        <div className="flex flex-col items-center gap-3 border-t border-primary/10 pt-8 text-sm text-sub">
          빠른 상담이 필요하신가요?
          <KakaoLinkButton url={kakaoUrl} />
        </div>
      )}
    </form>
  );
}
