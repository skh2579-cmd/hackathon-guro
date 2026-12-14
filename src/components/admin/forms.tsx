"use client";
// 관리자 입력 폼 (Server Action 호출). 실제 권한 검사·검증은 서버에서 수행된다.

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  adminApproveDesign,
  adminCleanupFiles,
  adminConvertQuote,
  adminFileUrl,
  adminLinkCustomer,
  adminUpdateCustomer,
  adminUpdateInquiry,
  adminUpdateOrder,
  adminUpdateOrderItemSizes,
  adminUpdateOrderPayment,
  adminUpdateOrderShipping,
  adminUpdateOrderStatus,
  adminSendPaymentGuide,
  adminUpdateQuote,
  adminUpdateSettings,
} from "@/app/actions/admin";
import { Field, FormMessage, Select, TextArea, TextInput } from "@/components/common/form";
import { ShippingFields, type ShippingValue } from "@/components/common/ShippingFields";
import { SizeQuantityInput, sizeInputTotal, toSizeInputValue, type SizeInputValue } from "@/components/common/SizeQuantityInput";
import type { ContactInfo } from "@/constants/contact";
import { SHIRT_COLORS } from "@/constants/design-studio";
import { INQUIRY_STATUS_LABELS, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, QUOTE_STATUS_LABELS, RECEIPT_TYPE_LABELS } from "@/constants/statuses";
import type { ActionResult } from "@/lib/actions/result";
import type { InquiryStatus, OrderStatus, PaymentStatus, QuoteStatus, ReceiptType } from "@/generated/prisma/enums";

type Msg = { type: "error" | "success"; text: string } | null;

function useAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const run = async <T,>(fn: () => Promise<ActionResult<T>>, success: string | ((data: T) => string | NonNullable<Msg>)) => {
    setPending(true);
    setMsg(null);
    const res = await fn();
    setPending(false);
    if (!res.ok) {
      setMsg({ type: "error", text: res.error });
      return null;
    }
    const out = typeof success === "function" ? success(res.data) : success;
    setMsg(typeof out === "string" ? { type: "success", text: out } : out);
    router.refresh();
    return res.data;
  };
  return { pending, msg, run };
}

function Btn({ pending, children, variant = "primary", type = "submit", onClick, disabled }: { pending?: boolean; children: ReactNode; variant?: "primary" | "outline"; type?: "submit" | "button"; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={pending || disabled}
      className={`h-11 px-5 text-sm font-medium transition-opacity disabled:opacity-40 ${variant === "primary" ? "bg-primary text-secondary hover:opacity-80" : "border border-primary text-primary hover:bg-primary hover:text-secondary"}`}
    >
      {pending ? "처리 중…" : children}
    </button>
  );
}

const dayValue = (d: string | Date | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : "");
/** 오늘 날짜 (한국 시간, YYYY-MM-DD) */
const todayKST = () => new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** 저장 결과 + 메일 결과를 한 문장으로. 메일 실패는 빨간 안내 */
function mailMsg(d: { mailedTo?: string; mailError?: string }, saved: string, mailKind: string): string | NonNullable<Msg> {
  if (d.mailError) return { type: "error", text: `${saved} 다만 ${mailKind}은 보내지 못했습니다 — ${d.mailError}`.trim() };
  if (d.mailedTo) return `${saved} ${d.mailedTo} 로 ${mailKind}을 보냈습니다.`.trim();
  return saved;
}

function MailCheckbox({ id, checked, onChange, label, detail }: { id: string; checked: boolean; onChange: (v: boolean) => void; label: string; detail: string }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5 text-sm text-primary">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#22211e]" />
      <span>
        {label}
        <span className="block text-xs text-sub">{detail}</span>
      </span>
    </label>
  );
}

// ───────── 견적 ─────────

export function QuoteAdminForm({
  id,
  status,
  quotedAmount,
  adminMemo,
  customerNote,
  recipient,
  locked,
}: {
  id: string;
  status: QuoteStatus;
  quotedAmount: number | null;
  adminMemo: string | null;
  customerNote: string | null;
  /** 견적 메일 받는 고객 주소 (없으면 null) */
  recipient: string | null;
  locked: boolean;
}) {
  const [form, setForm] = useState({ status, quotedAmount: quotedAmount?.toString() ?? "", adminMemo: adminMemo ?? "", customerNote: customerNote ?? "", sendEmail: false });
  const { pending, msg, run } = useAction();
  if (locked) return <p className="text-sm text-sub">주문으로 전환된 견적은 수정할 수 없습니다.</p>;
  const canEmail = form.status === "sent" && recipient !== null;
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const sendEmail = canEmail && form.sendEmail;
        void run(
          () => adminUpdateQuote(id, { ...form, sendEmail }),
          (d) => mailMsg(d, "저장했습니다.", "견적 메일"),
        ).then((d) => {
          if (d?.mailedTo) setForm((f) => ({ ...f, sendEmail: false }));
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="견적 상태" htmlFor="aq-status">
          <Select
            id="aq-status"
            value={form.status}
            onChange={(e) => {
              const next = e.target.value as QuoteStatus;
              // 처음 '견적 발송'으로 바꿀 때는 메일 보내기를 기본으로 켠다
              setForm({ ...form, status: next, sendEmail: next === "sent" && status !== "sent" });
            }}
          >
            {Object.entries(QUOTE_STATUS_LABELS)
              .filter(([v]) => v !== "converted")
              .map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="견적 금액 (원)" htmlFor="aq-amount" hint="부가세 포함 여부는 고객 안내 메시지에 적어 주세요.">
          <TextInput id="aq-amount" inputMode="numeric" placeholder="예: 300000" value={form.quotedAmount} onChange={(e) => setForm({ ...form, quotedAmount: e.target.value })} />
        </Field>
      </div>
      <Field label="고객 안내 메시지" htmlFor="aq-note" hint="고객 마이페이지와 견적 메일에 그대로 보입니다. 예: 부가세 별도, 제작 기간 3일">
        <TextArea id="aq-note" value={form.customerNote} onChange={(e) => setForm({ ...form, customerNote: e.target.value })} maxLength={2000} />
      </Field>
      <Field label="상담 메모 (내부용)" htmlFor="aq-memo" hint="관리자만 볼 수 있습니다.">
        <TextArea id="aq-memo" value={form.adminMemo} onChange={(e) => setForm({ ...form, adminMemo: e.target.value })} maxLength={5000} />
      </Field>
      {form.status === "sent" &&
        (recipient ? (
          <MailCheckbox id="aq-send" checked={form.sendEmail} onChange={(v) => setForm({ ...form, sendEmail: v })} label="저장하면서 고객에게 견적 메일 보내기" detail={`받는 사람: ${recipient} · 견적 금액과 고객 안내 메시지가 담깁니다.`} />
        ) : (
          <p className="text-xs text-sub">고객 이메일이 없어 견적 메일을 보낼 수 없습니다. 전화·문자로 안내해 주세요.</p>
        ))}
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Btn pending={pending}>{canEmail && form.sendEmail ? "저장하고 메일 보내기" : "저장"}</Btn>
      </div>
    </form>
  );
}

export function ConvertOrderForm({
  id,
  quotedAmount,
  desiredDueDate,
  approved,
  recipient,
}: {
  id: string;
  quotedAmount: number | null;
  desiredDueDate: string | Date | null;
  approved: boolean;
  /** 입금 안내 메일 받는 고객 주소 (없으면 null) */
  recipient: string | null;
}) {
  const router = useRouter();
  const [form, setForm] = useState({ totalAmount: quotedAmount?.toString() ?? "", dueDate: dayValue(desiredDueDate), shirtColor: "", memo: "", sendEmail: recipient !== null });
  const { pending, msg, run } = useAction();
  if (!approved) return <p className="text-sm text-sub">견적 상태를 &lsquo;승인&rsquo;으로 저장한 뒤 주문으로 전환할 수 있습니다. 견적 승인만으로는 주문이 생성되지 않습니다.</p>;
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!window.confirm("이 견적으로 주문을 확정할까요? 확정 후에는 견적을 수정할 수 없습니다.")) return;
        const data = await run(() => adminConvertQuote(id, { ...form, sendEmail: form.sendEmail && recipient !== null }), (d) => `주문 ${d.orderNumber} 이(가) 생성되었습니다.`);
        if (!data) return;
        // 주문은 만들어졌고 메일만 실패한 경우: 이동 전에 사유를 알린다 (주문 상세에서 다시 보낼 수 있음)
        if (data.mailError) window.alert(`주문 ${data.orderNumber} 이(가) 생성되었습니다.\n다만 입금 안내 메일은 보내지 못했습니다 — ${data.mailError}\n\n주문 상세의 '결제 · 증빙'에서 다시 보낼 수 있습니다.`);
        router.push(`/admin/orders/${data.orderId}`);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="주문 금액 (원)" htmlFor="co-amount" required>
          <TextInput id="co-amount" inputMode="numeric" value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} />
        </Field>
        <Field label="납기일" htmlFor="co-due">
          <TextInput id="co-due" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
        </Field>
        <Field label="의류 색상" htmlFor="co-color">
          <Select id="co-color" value={form.shirtColor} onChange={(e) => setForm({ ...form, shirtColor: e.target.value })}>
            <option value="">미지정</option>
            {SHIRT_COLORS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
            <option value="mixed">혼합/기타</option>
          </Select>
        </Field>
      </div>
      <Field label="메모 (상태 이력에 기록)" htmlFor="co-memo">
        <TextInput id="co-memo" value={form.memo} onChange={(e) => setForm({ ...form, memo: e.target.value })} maxLength={1000} />
      </Field>
      {recipient ? (
        <MailCheckbox id="co-send" checked={form.sendEmail} onChange={(v) => setForm({ ...form, sendEmail: v })} label="주문 확정과 함께 고객에게 입금 안내 메일 보내기" detail={`받는 사람: ${recipient} · 금액, 입금 계좌, 입금 기한이 담깁니다.`} />
      ) : (
        <p className="text-xs text-sub">고객 이메일이 없어 입금 안내 메일을 보낼 수 없습니다. 전화·문자로 계좌를 안내해 주세요.</p>
      )}
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Btn pending={pending}>주문으로 전환</Btn>
      </div>
    </form>
  );
}

// ───────── 주문 ─────────

export function OrderStatusForm({
  id,
  status,
  recipient,
  pickup,
  trackingNumber,
}: {
  id: string;
  status: OrderStatus;
  /** 출고 안내 메일 받는 고객 주소 (없으면 null) */
  recipient: string | null;
  /** 방문 수령 주문 */
  pickup: boolean;
  trackingNumber: string | null;
}) {
  const [next, setNext] = useState<OrderStatus>(status);
  const [memo, setMemo] = useState("");
  const [sendEmail, setSendEmail] = useState(false);
  const { pending, msg, run } = useAction();
  const mailOn = next === "shipped" && recipient !== null && sendEmail;
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (next === status) return;
        if (next === "cancelled" && !window.confirm("주문을 취소 상태로 변경할까요?")) return;
        if (await run(() => adminUpdateOrderStatus(id, next, memo, mailOn), (d) => mailMsg(d, "상태를 변경했습니다.", pickup ? "수령 안내 메일" : "출고 안내 메일"))) setMemo("");
      }}
    >
      <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <Field label="변경할 상태" htmlFor="os-status">
          <Select
            id="os-status"
            value={next}
            onChange={(e) => {
              const v = e.target.value as OrderStatus;
              setNext(v);
              // 출고 완료로 바꿀 때는 출고 안내 메일을 기본으로 켠다
              setSendEmail(v === "shipped" && recipient !== null);
            }}
          >
            {Object.entries(ORDER_STATUS_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="변경 메모" htmlFor="os-memo">
          <TextInput id="os-memo" value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={1000} placeholder="예: 인쇄 시작, 검수 완료 등" />
        </Field>
      </div>
      {next === "shipped" && next !== status && (
        <>
          {!pickup && !trackingNumber && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">송장번호가 아직 없습니다. 위 &lsquo;받는 방법 · 배송지&rsquo;에 먼저 넣으면 메일에 배송 조회 링크가 함께 담깁니다.</p>
          )}
          {recipient ? (
            <MailCheckbox
              id="os-send"
              checked={sendEmail}
              onChange={setSendEmail}
              label={pickup ? "고객에게 제작 완료 · 방문 수령 안내 메일 보내기" : "고객에게 출고 안내 메일 보내기"}
              detail={`받는 사람: ${recipient}${!pickup && trackingNumber ? ` · 송장번호 ${trackingNumber}와 배송 조회 링크가 담깁니다.` : ""}`}
            />
          ) : (
            <p className="text-xs text-sub">고객 이메일이 없어 안내 메일을 보낼 수 없습니다. 전화·문자로 알려 주세요.</p>
          )}
        </>
      )}
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Btn pending={pending} disabled={next === status}>
          {mailOn ? "상태 변경하고 메일 보내기" : "상태 변경"}
        </Btn>
      </div>
    </form>
  );
}

export function OrderInfoForm({ id, dueDate, adminMemo }: { id: string; dueDate: string | Date | null; adminMemo: string | null }) {
  const [form, setForm] = useState({ dueDate: dayValue(dueDate), adminMemo: adminMemo ?? "" });
  const { pending, msg, run } = useAction();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => adminUpdateOrder(id, form), "저장했습니다.");
      }}
    >
      <Field label="납기일" htmlFor="oi-due">
        <TextInput id="oi-due" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="max-w-xs" />
      </Field>
      <Field label="관리자 메모" htmlFor="oi-memo">
        <TextArea id="oi-memo" value={form.adminMemo} onChange={(e) => setForm({ ...form, adminMemo: e.target.value })} maxLength={5000} />
      </Field>
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Btn pending={pending}>저장</Btn>
      </div>
    </form>
  );
}

// ───────── 사이즈별 수량 ─────────

export function OrderItemSizeForm({ itemId, sizes, quantity, locked }: { itemId: string; sizes: Record<string, number> | null; quantity: number; locked: boolean }) {
  const [value, setValue] = useState<SizeInputValue>(toSizeInputValue(sizes));
  const [total, setTotal] = useState(String(quantity));
  const { pending, msg, run } = useAction();
  const sum = sizeInputTotal(value);
  if (locked) return null;
  return (
    <details className="mt-4 border-t border-line pt-4" open={!sizes}>
      <summary className="cursor-pointer text-sm font-medium text-primary">{sizes ? "사이즈별 수량 수정" : "사이즈별 수량 입력"}</summary>
      <form
        className="mt-4 flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => adminUpdateOrderItemSizes(itemId, { sizeQuantities: value, quantity: total }), "저장했습니다. 총 수량을 다시 계산했습니다.");
        }}
      >
        <SizeQuantityInput idPrefix={`oi-size-${itemId.slice(0, 8)}`} value={value} onChange={setValue} />
        {sum === 0 && (
          <Field label="총 수량 (사이즈 미정)" htmlFor={`oi-qty-${itemId.slice(0, 8)}`}>
            <TextInput id={`oi-qty-${itemId.slice(0, 8)}`} type="number" inputMode="numeric" min={1} value={total} onChange={(e) => setTotal(e.target.value)} className="max-w-[160px]" />
          </Field>
        )}
        <p className="text-xs text-sub">금액(소계)은 그대로이고 단가만 다시 계산됩니다. 금액이 바뀌면 결제 · 증빙에서 따로 확인해 주세요.</p>
        {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
        <div>
          <Btn pending={pending}>저장</Btn>
        </div>
      </form>
    </details>
  );
}

// ───────── 받는 방법 · 배송지 ─────────

export function OrderShippingForm({ id, value, trackingNumber, pickupAddress }: { id: string; value: ShippingValue; trackingNumber: string | null; pickupAddress: string | null }) {
  const [shipping, setShipping] = useState(value);
  const [tracking, setTracking] = useState(trackingNumber ?? "");
  const { pending, msg, run } = useAction();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => adminUpdateOrderShipping(id, { ...shipping, trackingNumber: tracking }), "저장했습니다.");
      }}
    >
      <ShippingFields idPrefix="os-ship" value={shipping} onChange={setShipping} pickupAddress={pickupAddress} />
      {shipping.deliveryMethod === "parcel" && (
        <Field label="송장번호" htmlFor="os-tracking" hint="입력하면 고객 마이페이지에 배송 조회 링크가 보입니다.">
          <TextInput id="os-tracking" inputMode="numeric" value={tracking} onChange={(e) => setTracking(e.target.value)} maxLength={50} />
        </Field>
      )}
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Btn pending={pending}>저장</Btn>
      </div>
    </form>
  );
}

// ───────── 결제 · 증빙 ─────────

export type PaymentFormValue = {
  paymentStatus: PaymentStatus;
  paidAmount: number | null;
  paidAt: string | Date | null;
  depositorName: string | null;
  receiptType: ReceiptType;
  receiptInfo: string | null;
  receiptIssuedAt: string | Date | null;
};

export function OrderPaymentForm({
  id,
  totalAmount,
  value,
  recipient,
  orderStatus,
}: {
  id: string;
  totalAmount: number;
  value: PaymentFormValue;
  recipient: string | null;
  orderStatus: OrderStatus;
}) {
  const cancelled = orderStatus === "cancelled";
  const initial = {
    paymentStatus: value.paymentStatus,
    paidAmount: value.paidAmount?.toString() ?? "",
    paidAt: dayValue(value.paidAt),
    depositorName: value.depositorName ?? "",
    receiptType: value.receiptType,
    receiptInfo: value.receiptInfo ?? "",
    receiptIssued: !!value.receiptIssuedAt,
    sendEmail: false,
  };
  const [form, setForm] = useState(initial);
  const { pending, msg, run } = useAction();
  const guide = useAction();
  const becomingPaid = form.paymentStatus === "paid" && value.paymentStatus !== "paid";
  const sendEmail = becomingPaid && recipient !== null && form.sendEmail;

  return (
    <div className="flex flex-col gap-5">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(
            () => adminUpdateOrderPayment(id, { ...form, sendEmail }),
            (d) => mailMsg(d, d.advanced ? "저장했고, 주문 상태를 ‘제작 대기’로 넘겼습니다." : "저장했습니다.", "입금 확인 메일"),
          );
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="결제 상태" htmlFor="op-status">
            <Select
              id="op-status"
              value={form.paymentStatus}
              onChange={(e) => {
                const next = e.target.value as PaymentStatus;
                const toPaid = next === "paid" && value.paymentStatus !== "paid";
                setForm({
                  ...form,
                  paymentStatus: next,
                  // 입금 확인으로 바꿀 때: 금액·날짜 기본값을 채우고 입금 확인 메일을 기본으로 켠다
                  paidAmount: next !== "pending" && !form.paidAmount ? totalAmount.toString() : form.paidAmount,
                  paidAt: next !== "pending" && !form.paidAt ? todayKST() : form.paidAt,
                  sendEmail: toPaid && recipient !== null,
                });
              }}
            >
              {Object.entries(PAYMENT_STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="입금자명" htmlFor="op-depositor">
            <TextInput id="op-depositor" value={form.depositorName} onChange={(e) => setForm({ ...form, depositorName: e.target.value })} maxLength={50} placeholder="통장에 찍힌 이름" />
          </Field>
          {form.paymentStatus !== "pending" && (
            <>
              <Field label="입금액 (원)" htmlFor="op-amount" hint={Number(form.paidAmount.replace(/[,\s]/g, "")) !== totalAmount && form.paidAmount ? `주문 금액 ${totalAmount.toLocaleString()}원과 다릅니다.` : undefined}>
                <TextInput id="op-amount" inputMode="numeric" value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: e.target.value })} />
              </Field>
              <Field label="입금일" htmlFor="op-date">
                <TextInput id="op-date" type="date" value={form.paidAt} onChange={(e) => setForm({ ...form, paidAt: e.target.value })} />
              </Field>
            </>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <Field label="증빙" htmlFor="op-receipt">
            <Select id="op-receipt" value={form.receiptType} onChange={(e) => setForm({ ...form, receiptType: e.target.value as ReceiptType })}>
              {Object.entries(RECEIPT_TYPE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          {form.receiptType !== "none" && (
            <Field label="발행 정보" htmlFor="op-receipt-info" hint={form.receiptType === "tax_invoice" ? "사업자등록번호, 받을 이메일" : "휴대폰 번호 또는 사업자등록번호"}>
              <TextInput id="op-receipt-info" value={form.receiptInfo} onChange={(e) => setForm({ ...form, receiptInfo: e.target.value })} maxLength={300} />
            </Field>
          )}
        </div>
        {form.receiptType !== "none" && (
          <label htmlFor="op-issued" className="flex cursor-pointer items-center gap-2.5 text-sm text-primary">
            <input id="op-issued" type="checkbox" checked={form.receiptIssued} onChange={(e) => setForm({ ...form, receiptIssued: e.target.checked })} className="h-4 w-4 accent-[#22211e]" />
            {RECEIPT_TYPE_LABELS[form.receiptType]} 발행 완료
          </label>
        )}
        {becomingPaid && orderStatus === "confirmed" && <p className="text-xs text-sub">저장하면 주문 상태가 &lsquo;주문 확정&rsquo;에서 &lsquo;제작 대기&rsquo;로 자동으로 넘어갑니다.</p>}
        {becomingPaid &&
          (recipient ? (
            <MailCheckbox id="op-send" checked={form.sendEmail} onChange={(v) => setForm({ ...form, sendEmail: v })} label="저장하면서 고객에게 입금 확인 메일 보내기" detail={`받는 사람: ${recipient}`} />
          ) : (
            <p className="text-xs text-sub">고객 이메일이 없어 입금 확인 메일을 보낼 수 없습니다.</p>
          ))}
        {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
        <div>
          <Btn pending={pending}>{sendEmail ? "저장하고 메일 보내기" : "저장"}</Btn>
        </div>
      </form>
      {value.paymentStatus === "pending" && !cancelled && recipient && (
        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <p className="text-xs text-sub">입금 계좌·금액·기한을 담은 안내 메일을 {recipient} 로 보냅니다.</p>
          {guide.msg && <FormMessage type={guide.msg.type}>{guide.msg.text}</FormMessage>}
          <div>
            <Btn type="button" variant="outline" pending={guide.pending} onClick={() => void guide.run(() => adminSendPaymentGuide(id), (d) => mailMsg(d, "", "입금 안내 메일"))}>
              입금 안내 메일 보내기
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}

// ───────── 문의 ─────────

export function InquiryAdminForm({ id, status, adminMemo }: { id: string; status: InquiryStatus; adminMemo: string | null }) {
  const [form, setForm] = useState({ status, adminMemo: adminMemo ?? "" });
  const { pending, msg, run } = useAction();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => adminUpdateInquiry(id, form), "저장했습니다. 처리 담당자로 기록되었습니다.");
      }}
    >
      <Field label="처리 상태" htmlFor="ai-status">
        <Select id="ai-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as InquiryStatus })} className="max-w-xs">
          {Object.entries(INQUIRY_STATUS_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="답변 메모" htmlFor="ai-memo" hint="고객에게 안내한 내용과 처리 결과를 기록합니다. (고객에게 자동 발송되지 않음)">
        <TextArea id="ai-memo" value={form.adminMemo} onChange={(e) => setForm({ ...form, adminMemo: e.target.value })} maxLength={5000} />
      </Field>
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Btn pending={pending}>저장</Btn>
      </div>
    </form>
  );
}

// ───────── 고객 ─────────

export function CustomerAdminForm({ id, initial }: { id: string; initial: { companyName: string; contactName: string; phone: string; email: string; memo: string } }) {
  const [form, setForm] = useState(initial);
  const { pending, msg, run } = useAction();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => adminUpdateCustomer(id, form), "저장했습니다.");
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="업체명" htmlFor="ac-company">
          <TextInput id="ac-company" value={form.companyName} onChange={set("companyName")} />
        </Field>
        <Field label="담당자" htmlFor="ac-contact" required>
          <TextInput id="ac-contact" value={form.contactName} onChange={set("contactName")} />
        </Field>
        <Field label="전화번호" htmlFor="ac-phone" required>
          <TextInput id="ac-phone" value={form.phone} onChange={set("phone")} />
        </Field>
        <Field label="이메일" htmlFor="ac-email" required>
          <TextInput id="ac-email" value={form.email} onChange={set("email")} />
        </Field>
      </div>
      <Field label="관리자 메모" htmlFor="ac-memo">
        <TextArea id="ac-memo" value={form.memo} onChange={set("memo")} maxLength={5000} />
      </Field>
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Btn pending={pending}>저장</Btn>
      </div>
    </form>
  );
}

export function LinkCustomerForm({ id }: { id: string }) {
  const [email, setEmail] = useState("");
  const { pending, msg, run } = useAction();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!window.confirm(`${email} 회원 계정에 이 고객 정보를 연결할까요? 비회원으로 접수한 견적·문의도 회원 내역에 표시됩니다.`)) return;
        void run(() => adminLinkCustomer(id, email), "회원 계정에 연결했습니다.");
      }}
    >
      <p className="text-xs text-sub">비회원으로 접수한 고객이 가입한 경우, 본인 확인 후 가입 이메일로 연결합니다 (spec §8.4).</p>
      <div className="flex gap-2">
        <TextInput type="email" placeholder="회원 가입 이메일" value={email} onChange={(e) => setEmail(e.target.value)} className="max-w-sm" />
        <Btn pending={pending} variant="outline" disabled={!email}>
          연결
        </Btn>
      </div>
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
    </form>
  );
}

// ───────── 디자인 / 파일 ─────────

export function ApproveDesignButton({ id }: { id: string }) {
  const { pending, msg, run } = useAction();
  return (
    <div className="flex flex-col gap-3">
      <Btn
        type="button"
        pending={pending}
        onClick={() => {
          if (!window.confirm("이 디자인을 최종 승인 디자인으로 지정할까요? 지정 후 고객은 디자인을 수정할 수 없습니다.")) return;
          void run(() => adminApproveDesign(id), "최종 승인 디자인으로 지정했습니다.");
        }}
      >
        최종 승인 디자인 지정
      </Btn>
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
    </div>
  );
}

/** 비공개 파일 다운로드 — 클릭할 때 10분짜리 서명 URL 발급 */
export function FileButton({ assetId, label }: { assetId: string; label: string }) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        const res = await adminFileUrl(assetId);
        setPending(false);
        if (!res.ok) return window.alert(res.error);
        window.open(res.data.url, "_blank", "noopener,noreferrer");
      }}
      className="inline-flex items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline disabled:opacity-50"
      data-asset-id={assetId}
    >
      ↓ {pending ? "준비 중…" : label}
    </button>
  );
}

// ───────── 설정 ─────────

export function SettingsForm({ initial }: { initial: ContactInfo }) {
  const [form, setForm] = useState({
    phone: initial.phone ?? "",
    email: initial.email ?? "",
    address: initial.address ?? "",
    kakaoChannelUrl: initial.kakaoChannelUrl ?? "",
    businessHours: initial.businessHours ?? "",
  });
  const { pending, msg, run } = useAction();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <form
      className="flex max-w-2xl flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => adminUpdateSettings(form), "저장했습니다. 홈페이지에 바로 반영됩니다.");
      }}
    >
      <Field label="전화번호" htmlFor="st-phone">
        <TextInput id="st-phone" value={form.phone} onChange={set("phone")} />
      </Field>
      <Field label="이메일" htmlFor="st-email">
        <TextInput id="st-email" value={form.email} onChange={set("email")} />
      </Field>
      <Field label="사업장 주소" htmlFor="st-address">
        <TextInput id="st-address" value={form.address} onChange={set("address")} />
      </Field>
      <Field label="카카오톡 채널 주소" htmlFor="st-kakao" hint="https://pf.kakao.com/_xxxxx 형식. 비우면 카카오톡 상담 버튼이 숨겨집니다.">
        <TextInput id="st-kakao" value={form.kakaoChannelUrl} onChange={set("kakaoChannelUrl")} />
      </Field>
      <Field label="운영시간" htmlFor="st-hours" hint="예: 평일 09:00 - 18:00 (주말·공휴일 휴무)">
        <TextInput id="st-hours" value={form.businessHours} onChange={set("businessHours")} />
      </Field>
      <p className="text-xs text-sub">비워 둔 항목은 홈페이지에 표시되지 않습니다. 확인되지 않은 정보는 입력하지 마세요 (spec §5.7).</p>
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Btn pending={pending}>저장</Btn>
      </div>
    </form>
  );
}

export function CleanupButton() {
  const { pending, msg, run } = useAction();
  return (
    <div className="flex flex-col gap-3">
      <Btn
        type="button"
        variant="outline"
        pending={pending}
        onClick={() => {
          if (!window.confirm("업로드 후 24시간이 지나도 견적·디자인에 연결되지 않은 파일을 삭제할까요?")) return;
          void run(() => adminCleanupFiles(), (d) => `정리 완료: DB 기록 ${d.unlinked}개, 기록 없는 파일 ${d.untracked}개 삭제`);
        }}
      >
        연결 안 된 파일 정리
      </Btn>
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
    </div>
  );
}
