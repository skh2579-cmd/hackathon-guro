// 택배 접수용 엑셀 다운로드 (관리자 전용) — 로젠택배 프로그램 '엑셀 일괄 접수'에 넣는 파일
// ?status=주문 상태 &payment=결제 필터 (주문 목록에서 고른 조건 그대로)
import { connection } from "next/server";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/constants/statuses";
import type { OrderStatus } from "@/generated/prisma/enums";
import { isAdmin } from "@/lib/auth/actor";
import { getCurrentActor } from "@/lib/auth/server";
import { getDb } from "@/lib/prisma";
import { buildXlsx, XLSX_CONTENT_TYPE } from "@/lib/xlsx";
import { logActivity } from "@/services/activity";
import { listShippingExport, SHIPPING_EXPORT_COLUMNS, type PaymentFilter } from "@/services/orders";

export async function GET(request: Request) {
  await connection(); // 요청마다 실행 (로그인 확인)
  const actor = await getCurrentActor();
  if (!isAdmin(actor)) return new Response("Forbidden", { status: 403 });

  const params = new URL(request.url).searchParams;
  const s = params.get("status");
  const p = params.get("payment");
  const status = s && s in ORDER_STATUS_LABELS ? (s as OrderStatus) : undefined;
  const payment = p && (p in PAYMENT_STATUS_LABELS || p === "overdue") ? (p as PaymentFilter) : undefined;

  const { rows, missing } = await listShippingExport(actor, { status, payment });
  const file = buildXlsx(
    "택배접수",
    [SHIPPING_EXPORT_COLUMNS.map((c) => c.header), ...rows],
    SHIPPING_EXPORT_COLUMNS.map((c) => c.width),
  );

  // 개인정보(이름·연락처·주소) 내려받기 기록
  await logActivity(getDb(), actor, {
    action: "order.shipping_export",
    targetType: "order",
    summary: `택배 접수 엑셀 다운로드 ${rows.length}건${missing.length ? ` (배송지 없는 ${missing.length}건 제외: ${missing.slice(0, 10).join(", ")}${missing.length > 10 ? " 외" : ""})` : ""}`,
  });

  const day = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
  const filename = `택배접수_${day}.xlsx`;
  return new Response(file as BodyInit, {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="shipping_${day}.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
