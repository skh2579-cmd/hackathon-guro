// 거래명세서 (인쇄 · PDF 저장) — 관리자 전용, 사이드바 없는 A4 화면
import type { Metadata } from "next";
import { Suspense } from "react";
import { DocFooter, DocSheet, InfoRows, ItemsTable, SupplierTable, TotalLine } from "@/components/admin/documents";
import { PrintToolbar } from "@/components/admin/PrintToolbar";
import { BANK_ACCOUNT, COURIER } from "@/constants/business";
import { SHIRT_COLORS } from "@/constants/design-studio";
import { DELIVERY_METHOD_LABELS, PAYMENT_STATUS_LABELS, PRINT_SIDE_LABELS } from "@/constants/statuses";
import { requireAdminPage } from "@/lib/auth/guard";
import { parseVatMode, splitVat, sumVat } from "@/lib/money";
import { formatSizes } from "@/lib/sizes";
import { formatDay, formatKRW } from "@/lib/utils/format";
import { formatAddress } from "@/lib/validations/shipping";
import { getSiteSettings } from "@/services/cached";
import { getOrderForAdmin } from "@/services/orders";

export const metadata: Metadata = { title: "거래명세서", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function Content({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const actor = await requireAdminPage(`/admin/print/order/${id}`);
  const [o, contact] = await Promise.all([getOrderForAdmin(actor, id), getSiteSettings()]);
  const vat = parseVatMode(sp.vat);

  const lines = o.items.map((item) => {
    const split = splitVat(item.subtotal, vat);
    const color = item.shirtColor ? (SHIRT_COLORS.find((c) => c.id === item.shirtColor)?.label ?? item.shirtColor) : null;
    return {
      name: `${item.clothingType} ${item.printingMethod} 프린팅`,
      note: `${PRINT_SIDE_LABELS[item.printSide]} 인쇄${color ? ` · ${color}` : ""}${item.design ? ` · 디자인 ${item.design.designNumber}` : ""}`,
      spec: formatSizes(item.sizeQuantities) || "-",
      quantity: item.quantity,
      unitPrice: Math.round(split.supply / item.quantity),
      split,
    };
  });
  const totals = sumVat(lines.map((l) => l.split));
  const tradeDate = o.completedAt ?? o.confirmedAt ?? o.createdAt;
  const shipping = o.deliveryMethod === "pickup" ? DELIVERY_METHOD_LABELS.pickup : o.address ? `${DELIVERY_METHOD_LABELS.parcel} · ${formatAddress(o)} (${o.recipientName ?? "-"})` : `${DELIVERY_METHOD_LABELS.parcel} · 배송지 미입력`;

  return (
    <>
      <PrintToolbar backHref={`/admin/orders/${o.id}`} backLabel={`${o.orderNumber} 주문 상세`} vat={vat} warning={o.orderStatus === "cancelled" ? "취소된 주문입니다." : null} />
      <DocSheet title="거래명세서">
        <div className="grid grid-cols-[1fr_1.15fr] gap-4">
          <div className="flex flex-col gap-3">
            <InfoRows
              rows={[
                ["주문번호", o.orderNumber],
                ["거래일자", formatDay(tradeDate)],
              ]}
            />
            <InfoRows
              rows={[
                ["공급받는자", `${o.customer.companyName ? `${o.customer.companyName} · ` : ""}${o.customer.contactName} 귀하`],
                ["연락처", `${o.customer.phone}${o.customer.email ? ` · ${o.customer.email}` : ""}`],
              ]}
            />
          </div>
          <SupplierTable contact={contact} />
        </div>

        <TotalLine label="합계금액" total={totals.total} vat={vat} />
        <ItemsTable vat={vat} totals={totals} lines={lines} />

        <InfoRows
          rows={[
            ["결제", `${PAYMENT_STATUS_LABELS[o.paymentStatus]}${o.paymentStatus === "pending" ? ` · 입금 계좌 ${BANK_ACCOUNT.bank} ${BANK_ACCOUNT.number} (예금주 ${BANK_ACCOUNT.holder})` : ` · ${formatKRW(o.paidAmount)} · ${formatDay(o.paidAt)}`}`],
            ["받는 방법", shipping],
            ...(o.trackingNumber ? ([["송장번호", `${COURIER.name} ${o.trackingNumber}`]] as [string, string][]) : []),
          ]}
        />
        <div className="mt-2 flex justify-end gap-10 text-[13px]">
          <span>
            인수자 <span className="inline-block w-36 border-b border-black" /> (인)
          </span>
        </div>
        <DocFooter contact={contact} />
      </DocSheet>
    </>
  );
}

export default function OrderStatementPage(props: Props) {
  return (
    <main className="min-h-screen bg-background px-4 py-8 print:bg-white print:p-0">
      <Suspense fallback={<p className="text-center text-sm text-sub">불러오는 중…</p>}>
        <Content {...props} />
      </Suspense>
    </main>
  );
}
