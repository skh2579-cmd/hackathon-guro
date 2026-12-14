// 택배사 결과 파일의 송장번호를 주문에 연결하는 규칙 (DB 없이 계산 — 서비스에서 주문 목록을 넣어 준다)
// 1) 줄 어딘가에 주문번호(TO-000001)가 있으면 그 주문
// 2) 없으면 받는 분 이름 + 전화번호(숫자만 비교)가 같은 주문 — 한 건일 때만

export type TrackingCandidate = {
  id: string;
  orderNumber: string;
  recipientName: string | null;
  recipientPhone: string | null;
  trackingNumber: string | null;
};

export type TrackingMatch = {
  /** 파일의 줄 번호 (엑셀에서 보이는 번호) */
  line: number;
  trackingNumber: string;
  /** 파일에 적힌 받는 분 (확인용) */
  recipient: string;
  orderId: string | null;
  orderNumber: string | null;
  /** matched: 입력 예정 / same: 이미 같은 번호 / skip: 연결 못 함 */
  result: "matched" | "same" | "skip";
  note: string | null;
};

export class TrackingFileError extends Error {}

const digits = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");
const clean = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const ORDER_NO = /TO-\d{6}/i;

type Columns = { header: number; tracking: number; orderNo: number | null; name: number | null; phones: number[] };

/** 머리글 줄과 열 위치 찾기 (처음 10줄 안에서 '송장'이 들어간 칸이 있는 줄) */
export function findColumns(rows: string[][]): Columns {
  for (let r = 0; r < Math.min(rows.length, 10); r++) {
    const cells = rows[r].map((c) => clean(c).replace(/\s/g, ""));
    const tracking = cells.findIndex((c) => c.includes("송장") && !c.includes("일자") && !c.includes("날짜"));
    if (tracking < 0) continue;
    // 보내는 사람(송하인·발송인) 칸은 제외
    const isSender = (c: string) => c.includes("송하인") || c.includes("발송인") || c.includes("보내는");
    const name = cells.findIndex((c) => !isSender(c) && (/^(수하인|수취인|받는분|받는사람|고객)(명|성명|이름)?$/.test(c) || c === "이름" || c === "성명"));
    const phones = cells.flatMap((c, i) => (!isSender(c) && /(전화|휴대|핸드폰|연락처)/.test(c) ? [i] : []));
    const orderNo = cells.findIndex((c) => c.includes("주문번호"));
    return { header: r, tracking, orderNo: orderNo >= 0 ? orderNo : null, name: name >= 0 ? name : null, phones };
  }
  throw new TrackingFileError("송장번호 열을 찾지 못했습니다. 머리글(첫 줄)에 '송장'이 들어간 열이 있어야 합니다. (예: 운송장번호)");
}

export function matchTracking(rows: string[][], candidates: TrackingCandidate[]): TrackingMatch[] {
  const cols = findColumns(rows);
  const byNumber = new Map(candidates.map((c) => [c.orderNumber.toUpperCase(), c]));
  const used = new Set<string>();
  const out: TrackingMatch[] = [];

  for (let r = cols.header + 1; r < rows.length; r++) {
    const row = rows[r] ?? [];
    const rawTracking = clean(row[cols.tracking]);
    if (!rawTracking) continue; // 빈 줄
    const trackingNumber = rawTracking.replace(/\s/g, "");
    const recipient = cols.name !== null ? clean(row[cols.name]) : "";
    const base = { line: r + 1, trackingNumber, recipient };
    const skip = (note: string): TrackingMatch => ({ ...base, orderId: null, orderNumber: null, result: "skip", note });

    if (digits(trackingNumber).length < 8) {
      out.push(skip("송장번호 형식이 아닙니다"));
      continue;
    }

    // 1) 주문번호 (주문번호 열 우선, 없으면 줄 전체에서)
    const noText = (cols.orderNo !== null ? row[cols.orderNo] : undefined) ?? "";
    const found = (noText.match(ORDER_NO) ?? row.join(" ").match(ORDER_NO))?.[0]?.toUpperCase();
    let order: TrackingCandidate | undefined;
    if (found) {
      order = byNumber.get(found);
      if (!order) {
        out.push(skip(`${found} 주문이 없거나 택배 주문이 아닙니다`));
        continue;
      }
    } else {
      // 2) 받는 분 이름 + 전화번호
      const phones = cols.phones.map((i) => digits(row[i])).filter((p) => p.length >= 9);
      if (!recipient || phones.length === 0) {
        out.push(skip("주문번호도, 받는 분 이름·전화번호도 없습니다"));
        continue;
      }
      const hits = candidates.filter((c) => clean(c.recipientName ?? "") === recipient && phones.includes(digits(c.recipientPhone)));
      if (hits.length === 0) {
        out.push(skip("이름·전화번호가 같은 주문이 없습니다"));
        continue;
      }
      if (hits.length > 1) {
        out.push(skip(`이름·전화번호가 같은 주문이 ${hits.length}건 있습니다 (${hits.map((h) => h.orderNumber).join(", ")}) — 주문 상세에서 직접 입력해 주세요`));
        continue;
      }
      order = hits[0];
    }

    if (used.has(order.id)) {
      out.push({ ...skip("같은 주문이 파일에 두 번 있습니다 — 첫 줄만 씁니다"), orderNumber: order.orderNumber });
      continue;
    }
    used.add(order.id);
    if (order.trackingNumber && digits(order.trackingNumber) === digits(trackingNumber)) {
      out.push({ ...base, orderId: order.id, orderNumber: order.orderNumber, result: "same", note: "이미 같은 송장번호" });
      continue;
    }
    out.push({
      ...base,
      orderId: order.id,
      orderNumber: order.orderNumber,
      result: "matched",
      note: order.trackingNumber ? `기존 송장번호 ${order.trackingNumber}를 바꿉니다` : null,
    });
  }
  return out;
}
