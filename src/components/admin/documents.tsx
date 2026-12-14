// 견적서·거래명세서 공통 부품 (A4 인쇄용, 흑백)
import type { ReactNode } from "react";
import type { ContactInfo } from "@/constants/contact";
import { BUSINESS, CUSTOMER_CENTER } from "@/constants/business";
import { amountToKorean, VAT_MODE_LABELS, type VatMode, type VatSplit } from "@/lib/money";

const won = (n: number | null) => (n === null ? "" : n.toLocaleString("ko-KR"));
const cell = "border border-black px-2 py-1.5 align-middle";
const head = `${cell} bg-[#f2f2f2] text-center font-medium`;

/**
 * A4 용지 한 장 — 화면에서는 가운데 종이처럼, 인쇄할 때는 여백만.
 * 서식이 깨지지 않도록 화면에서도 A4 폭을 그대로 두고, 좁은 화면(휴대폰)에서는 옆으로 밀어 본다.
 */
export function DocSheet({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      {/* 인쇄 용지·여백 */}
      <style>{`@page { size: A4; margin: 12mm; } @media print { html, body { background: #fff !important; } }`}</style>
      <div className="-mx-4 overflow-x-auto px-4 pb-2 print:mx-0 print:overflow-visible print:p-0">
        <article className="mx-auto flex w-[210mm] min-w-[210mm] flex-col gap-5 bg-white p-[12mm] text-[12px] leading-snug text-black shadow-card print:w-auto print:min-w-0 print:p-0 print:shadow-none">
          <h1 className="text-center font-display text-[28px] font-semibold tracking-[0.6em]">{title}</h1>
          {children}
        </article>
      </div>
    </>
  );
}

/** 공급자 (우리 회사) 표 */
export function SupplierTable({ contact }: { contact: ContactInfo }) {
  const phone = contact.phone ?? CUSTOMER_CENTER.phone;
  return (
    <table className="w-full border-collapse">
      <tbody>
        <tr>
          <th rowSpan={5} className={`${head} w-7 px-1 leading-tight`}>
            공<br />급<br />자
          </th>
          <th className={`${head} w-[72px]`}>등록번호</th>
          <td className={cell} colSpan={3}>
            <span className="text-[14px] font-semibold tracking-wider">{BUSINESS.registrationNumber}</span>
          </td>
        </tr>
        <tr>
          <th className={head}>상호</th>
          <td className={cell}>{BUSINESS.companyName}</td>
          <th className={`${head} w-[44px]`}>대표</th>
          <td className={`${cell} relative`}>
            {BUSINESS.ceo}
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-[#666]">(인)</span>
          </td>
        </tr>
        <tr>
          <th className={head}>주소</th>
          <td className={cell} colSpan={3}>
            {contact.address ?? BUSINESS.address}
          </td>
        </tr>
        <tr>
          <th className={head}>업태</th>
          <td className={cell}>{BUSINESS.businessType ?? ""}</td>
          <th className={head}>종목</th>
          <td className={cell}>{BUSINESS.businessItem ?? ""}</td>
        </tr>
        <tr>
          <th className={head}>연락처</th>
          <td className={cell} colSpan={3}>
            전화 {phone} · 팩스 {BUSINESS.fax}
            {contact.email ? ` · ${contact.email}` : ""}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** "합계금액 일금 삼십만원정 (₩300,000)" */
export function TotalLine({ label, total, vat }: { label: string; total: number | null; vat: VatMode }) {
  return (
    <table className="w-full border-collapse">
      <tbody>
        <tr>
          <th className={`${head} w-[110px] text-[13px]`}>{label}</th>
          <td className={`${cell} text-[14px]`}>
            {total === null ? (
              <span className="text-[#666]">금액 미정</span>
            ) : (
              <>
                <span className="font-semibold">일금 {amountToKorean(total)}원정</span>
                <span className="ml-3">(₩{won(total)})</span>
                <span className="ml-3 text-[11px] text-[#555]">{vat === "none" ? "" : vat === "included" ? "부가세 포함" : "부가세 포함 (공급가액 + 세액)"}</span>
              </>
            )}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export type DocLine = { name: string; spec: string; quantity: number; unitPrice: number | null; split: VatSplit | null; note?: string };

/** 품목 표 (최소 줄 수만큼 빈 줄을 채워 서식처럼 보이게) */
export function ItemsTable({ lines, totals, vat, minRows = 6 }: { lines: DocLine[]; totals: VatSplit | null; vat: VatMode; minRows?: number }) {
  const showTax = vat !== "none";
  const blanks = Math.max(0, minRows - lines.length);
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr>
          <th className={`${head} w-8`}>No</th>
          <th className={head}>품목</th>
          <th className={head}>규격 · 사이즈</th>
          <th className={`${head} w-[52px]`}>수량</th>
          <th className={`${head} w-[72px]`}>단가</th>
          <th className={`${head} w-[88px]`}>{showTax ? "공급가액" : "금액"}</th>
          {showTax && <th className={`${head} w-[72px]`}>세액</th>}
        </tr>
      </thead>
      <tbody>
        {lines.map((l, i) => (
          <tr key={i}>
            <td className={`${cell} text-center`}>{i + 1}</td>
            <td className={cell}>
              {l.name}
              {l.note && <span className="block text-[10.5px] text-[#555]">{l.note}</span>}
            </td>
            <td className={`${cell} text-[11px]`}>{l.spec}</td>
            <td className={`${cell} text-right`}>{l.quantity.toLocaleString("ko-KR")}</td>
            <td className={`${cell} text-right`}>{won(l.unitPrice)}</td>
            <td className={`${cell} text-right`}>{won(l.split?.supply ?? null)}</td>
            {showTax && <td className={`${cell} text-right`}>{won(l.split?.tax ?? null)}</td>}
          </tr>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <tr key={`b${i}`} className="h-[26px]">
            <td className={cell} />
            <td className={cell} />
            <td className={cell} />
            <td className={cell} />
            <td className={cell} />
            <td className={cell} />
            {showTax && <td className={cell} />}
          </tr>
        ))}
        <tr>
          <th className={head} colSpan={3}>
            합계
          </th>
          <td className={`${cell} text-right font-medium`}>{lines.reduce((n, l) => n + l.quantity, 0).toLocaleString("ko-KR")}</td>
          <td className={cell} />
          <td className={`${cell} text-right font-semibold`}>{won(totals?.supply ?? null)}</td>
          {showTax && <td className={`${cell} text-right font-semibold`}>{won(totals?.tax ?? null)}</td>}
        </tr>
        {showTax && totals && (
          <tr>
            <th className={head} colSpan={5}>
              {VAT_MODE_LABELS[vat]} · 합계 금액
            </th>
            <td className={`${cell} text-right text-[13px] font-semibold`} colSpan={2}>
              ₩{won(totals.total)}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

/** 이름표 + 내용 한 줄씩 (받는 쪽 정보, 비고 등) */
export function InfoRows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <table className="w-full border-collapse">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <th className={`${head} w-[84px]`}>{k}</th>
            <td className={`${cell} whitespace-pre-line`}>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function DocFooter({ contact }: { contact: ContactInfo }) {
  return (
    <p className="mt-2 border-t border-black pt-2 text-center text-[10.5px] tracking-wide text-[#444]">
      TWO&amp;ART PRINT STUDIO · {BUSINESS.companyName} · {contact.phone ?? CUSTOMER_CENTER.phone}
      {contact.email ? ` · ${contact.email}` : ""}
    </p>
  );
}
