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
  adminUpdateOrderStatus,
  adminUpdateQuote,
  adminUpdateSettings,
} from "@/app/actions/admin";
import { Field, FormMessage, Select, TextArea, TextInput } from "@/components/common/form";
import type { ContactInfo } from "@/constants/contact";
import { SHIRT_COLORS } from "@/constants/design-studio";
import { INQUIRY_STATUS_LABELS, ORDER_STATUS_LABELS, QUOTE_STATUS_LABELS } from "@/constants/statuses";
import type { ActionResult } from "@/lib/actions/result";
import type { InquiryStatus, OrderStatus, QuoteStatus } from "@/generated/prisma/enums";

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
          (d) =>
            d.mailError
              ? { type: "error", text: `저장했습니다. 다만 견적 메일은 보내지 못했습니다 — ${d.mailError}` }
              : d.mailedTo
                ? `저장했고, ${d.mailedTo} 로 견적 메일을 보냈습니다.`
                : "저장했습니다.",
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
          <label htmlFor="aq-send" className="flex cursor-pointer items-start gap-2.5 text-sm text-primary">
            <input id="aq-send" type="checkbox" checked={form.sendEmail} onChange={(e) => setForm({ ...form, sendEmail: e.target.checked })} className="mt-0.5 h-4 w-4 accent-[#22211e]" />
            <span>
              저장하면서 고객에게 견적 메일 보내기
              <span className="block text-xs text-sub">받는 사람: {recipient} · 견적 금액과 고객 안내 메시지가 담깁니다.</span>
            </span>
          </label>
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

export function ConvertOrderForm({ id, quotedAmount, desiredDueDate, approved }: { id: string; quotedAmount: number | null; desiredDueDate: string | Date | null; approved: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState({ totalAmount: quotedAmount?.toString() ?? "", dueDate: dayValue(desiredDueDate), shirtColor: "", memo: "" });
  const { pending, msg, run } = useAction();
  if (!approved) return <p className="text-sm text-sub">견적 상태를 &lsquo;승인&rsquo;으로 저장한 뒤 주문으로 전환할 수 있습니다. 견적 승인만으로는 주문이 생성되지 않습니다.</p>;
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!window.confirm("이 견적으로 주문을 확정할까요? 확정 후에는 견적을 수정할 수 없습니다.")) return;
        const data = await run(() => adminConvertQuote(id, form), (d) => `주문 ${d.orderNumber} 이(가) 생성되었습니다.`);
        if (data) router.push(`/admin/orders/${data.orderId}`);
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
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Btn pending={pending}>주문으로 전환</Btn>
      </div>
    </form>
  );
}

// ───────── 주문 ─────────

export function OrderStatusForm({ id, status }: { id: string; status: OrderStatus }) {
  const [next, setNext] = useState<OrderStatus>(status);
  const [memo, setMemo] = useState("");
  const { pending, msg, run } = useAction();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (next === status) return;
        if (next === "cancelled" && !window.confirm("주문을 취소 상태로 변경할까요?")) return;
        if (await run(() => adminUpdateOrderStatus(id, next, memo), "상태를 변경했습니다.")) setMemo("");
      }}
    >
      <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <Field label="변경할 상태" htmlFor="os-status">
          <Select id="os-status" value={next} onChange={(e) => setNext(e.target.value as OrderStatus)}>
            {Object.entries(ORDER_STATUS_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="변경 메모" htmlFor="os-memo">
          <TextInput id="os-memo" value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={1000} placeholder="예: 인쇄 시작, 택배 송장번호 등" />
        </Field>
      </div>
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Btn pending={pending} disabled={next === status}>
          상태 변경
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
