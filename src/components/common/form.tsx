// 공통 폼 요소 — 디자인 시스템(spec §4) 일관성 유지
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import type { PrivacyNotice } from "@/constants/privacy";

const control =
  "w-full rounded-xl border border-transparent bg-secondary px-4 text-[15px] text-primary shadow-inset outline-none transition-colors placeholder:text-sub/60 focus:border-primary/40 disabled:opacity-50";

export function Field({ label, required, hint, children, htmlFor }: { label: string; required?: boolean; hint?: ReactNode; children: ReactNode; htmlFor: string }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium text-primary">
        {label}
        {required && <span className="ml-1 text-accent" aria-hidden>*</span>}
      </label>
      {children}
      {hint && <p className="text-xs leading-relaxed text-sub">{hint}</p>}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${control} h-12 ${props.className ?? ""}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${control} h-12 ${props.className ?? ""}`} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${control} min-h-32 py-3 leading-relaxed ${props.className ?? ""}`} />;
}

export function SubmitButton({ pending, children, className = "" }: { pending: boolean; children: ReactNode; className?: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={`flex h-14 w-full items-center justify-center rounded-full bg-primary text-sm font-medium text-secondary shadow-press transition-colors hover:bg-[#34322d] disabled:opacity-50 ${className}`}
    >
      {pending ? "처리 중…" : children}
    </button>
  );
}

export function FormMessage({ type, children }: { type: "error" | "success"; children: ReactNode }) {
  return (
    <p role={type === "error" ? "alert" : "status"} className={`whitespace-pre-line rounded-2xl px-4 py-3 text-sm ${type === "error" ? "bg-red-50 text-red-700" : "bg-secondary text-primary"}`}>
      {children}
    </p>
  );
}

/** 봇 차단용 숨은 입력 (사람에게는 보이지 않음) */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        웹사이트
        <input tabIndex={-1} autoComplete="off" name="website" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

/** 개인정보 수집·이용 동의 (spec §7.2, §11.5) */
export function PrivacyConsent({ notice, checked, onChange, id }: { notice: PrivacyNotice; checked: boolean; onChange: (v: boolean) => void; id: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-[1.25rem] bg-secondary p-5 shadow-card">
      <p className="text-sm font-semibold text-primary">개인정보 수집·이용 동의 (필수)</p>
      <dl className="grid grid-cols-[72px_1fr] gap-x-3 gap-y-1.5 text-xs leading-relaxed text-sub">
        <dt className="text-primary">수집 항목</dt>
        <dd>{notice.items}</dd>
        <dt className="text-primary">이용 목적</dt>
        <dd>{notice.purpose}</dd>
        <dt className="text-primary">보유 기간</dt>
        <dd>{notice.retention}</dd>
      </dl>
      <p className="text-xs text-sub">동의를 거부할 수 있으며, 거부 시 접수가 제한됩니다.</p>
      <label htmlFor={id} className="flex cursor-pointer items-center gap-2.5 text-sm text-primary">
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#22211e]" />
        위 내용을 확인했으며 개인정보 수집·이용에 동의합니다.
      </label>
    </div>
  );
}
