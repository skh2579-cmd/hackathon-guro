// 견적서 (인쇄 · PDF 저장) — 관리자 전용, 사이드바 없는 A4 화면
import type { Metadata } from "next";
import { Suspense } from "react";
import { DocFooter, DocSheet, InfoRows, ItemsTable, SupplierTable, TotalLine } from "@/components/admin/documents";
import { PrintToolbar } from "@/components/admin/PrintToolbar";
import { BANK_ACCOUNT, QUOTE_VALID_DAYS } from "@/constants/business";
import { DELIVERY_METHOD_LABELS, PRINT_SIDE_LABELS } from "@/constants/statuses";
import { requireAdminPage } from "@/lib/auth/guard";
import { parseVatMode, splitVat } from "@/lib/money";
import { formatSizes } from "@/lib/sizes";
import { formatDay } from "@/lib/utils/format";
import { formatAddress } from "@/lib/validations/shipping";
import { getSiteSettings } from "@/services/cached";
import { getQuoteForAdmin } from "@/services/quotes";

export const metadata: Metadata = { title: "견적서", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function Content({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const actor = await requireAdminPage(`/admin/print/quote/${id}`);
  const [q, contact] = await Promise.all([getQuoteForAdmin(actor, id), getSiteSettings()]);
  const vat = parseVatMode(sp.vat);

  const split = q.quotedAmount === null ? null : splitVat(q.quotedAmount, vat);
  const issued = new Date();
  const validUntil = new Date(issued.getTime() + QUOTE_VALID_DAYS * 24 * 60 * 60 * 1000);
  const sizes = formatSizes(q.sizeQuantities);

  return (
    <>
      <PrintToolbar
        backHref={`/admin/quotes/${q.id}`}
        backLabel={`${q.quoteNumber} 견적 상세`}
        vat={vat}
        warning={q.quotedAmount === null ? "견적 금액이 아직 없습니다. 견적 상세에서 금액을 먼저 저장하면 금액이 채워집니다." : null}
      />
      <DocSheet title="견적서">
        <div className="grid grid-cols-[1fr_1.15fr] gap-4">
          <div className="flex flex-col justify-between gap-3">
            <InfoRows
              rows={[
                ["견적번호", q.quoteNumber],
                ["견적일자", formatDay(issued)],
                ["유효기간", `${formatDay(validUntil)}까지 (${QUOTE_VALID_DAYS}일)`],
              ]}
            />
            <div className="flex flex-col gap-1 text-[13px]">
              <p className="text-[16px] font-semibold">
                {q.customer.companyName ? `${q.customer.companyName} ` : ""}
                {q.customer.contactName} 귀하
              </p>
              <p className="text-[#333]">
                {q.customer.phone}
                {q.customer.email ? ` · ${q.customer.email}` : ""}
              </p>
              <p className="mt-2">아래와 같이 견적합니다.</p>
            </div>
          </div>
          <SupplierTable contact={contact} />
        </div>

        <TotalLine label="합계금액" total={split?.total ?? null} vat={vat} />

        <ItemsTable
          vat={vat}
          totals={split}
          lines={[
            {
              name: `${q.clothingType} ${q.printingMethod} 프린팅`,
              note: `${PRINT_SIDE_LABELS[q.printSide]} 인쇄${q.printSize ? ` · 인쇄 크기 ${q.printSize}` : ""}${q.design ? ` · 디자인 ${q.design.designNumber}` : ""}`,
              spec: sizes || "사이즈 미정",
              quantity: q.quantity,
              unitPrice: split ? Math.round(split.supply / q.quantity) : null,
              split,
            },
          ]}
        />

        <InfoRows
          rows={[
            ...(q.customerNote ? ([["안내 사항", q.customerNote]] as [string, string][]) : []),
            ["희망 납기", formatDay(q.desiredDueDate)],
            [
              "받는 방법",
              q.deliveryMethod === "pickup" ? DELIVERY_METHOD_LABELS.pickup : q.address ? `${DELIVERY_METHOD_LABELS.parcel} · ${formatAddress(q)}` : `${DELIVERY_METHOD_LABELS.parcel} (배송지는 주문 확정 후 안내)`,
            ],
            ["결제 방법", `무통장 입금 · ${BANK_ACCOUNT.bank} ${BANK_ACCOUNT.number} (예금주 ${BANK_ACCOUNT.holder})`],
          ]}
        />
        <p className="text-[11px] leading-relaxed text-[#444]">
          · 본 견적은 유효기간 내 주문 확정 시 적용됩니다. · 디자인·수량·사이즈가 바뀌면 금액이 달라질 수 있습니다. · 주문 확정 후 입금이 확인되면 제작을 시작합니다.
        </p>
        <DocFooter contact={contact} />
      </DocSheet>
    </>
  );
}

export default function QuoteDocumentPage(props: Props) {
  return (
    <main className="min-h-screen bg-background px-4 py-8 print:bg-white print:p-0">
      <Suspense fallback={<p className="text-center text-sm text-sub">불러오는 중…</p>}>
        <Content {...props} />
      </Suspense>
    </main>
  );
}
