// 상태값 한글 표시 (spec §7.4, §9.6, §9.7). 값 자체는 DB enum (prisma/schema.prisma) 과 일치해야 한다.
import type { DeliveryMethod, DesignStatus, InquiryStatus, OrderStatus, PaymentMethod, PaymentStatus, PrintSideOption, QuoteStatus, ReceiptType } from "@/generated/prisma/enums";

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  received: "접수",
  reviewing: "검토 중",
  consulting: "상담 중",
  sent: "견적 발송",
  approved: "승인",
  rejected: "거절",
  converted: "주문 전환",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  quote_received: "견적 접수",
  consulting: "상담 진행",
  quote_sent: "견적 발송",
  confirmed: "주문 확정",
  waiting: "제작 대기",
  printing: "인쇄 작업 중",
  inspected: "검수 완료",
  shipped: "출고 완료",
  cancelled: "취소",
};

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: "신규",
  checking: "확인 중",
  answered: "답변 완료",
  closed: "처리 완료",
};

export const DESIGN_STATUS_LABELS: Record<DesignStatus, string> = {
  draft: "작성 중",
  submitted: "견적 연결",
  approved: "최종 승인",
};

export const PRINT_SIDE_LABELS: Record<PrintSideOption, string> = {
  front: "앞면",
  back: "뒷면",
  both: "앞면 + 뒷면",
};

/** 번호 형식 — 디자인 TA-000001 (spec §6.8), 견적 TQ-, 주문 TO- */
export const NUMBER_PREFIX = {
  design: "TA",
  quote: "TQ",
  order: "TO",
} as const;
export type NumberKind = keyof typeof NUMBER_PREFIX;

/** 고객 문의 유형 (CONTACT 문의 양식) */
export const INQUIRY_TYPES = ["인쇄 문의", "견적 문의", "주문·배송", "기타"] as const;

/** 견적 양식 선택지 (spec §7.2) — 1차 개발은 반팔 티셔츠 중심, 기타 의류는 상담 */
export const CLOTHING_TYPES = ["반팔 티셔츠", "긴팔 티셔츠", "맨투맨", "후드티", "기타 (요청사항에 기재)"] as const;

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "입금 대기",
  paid: "입금 확인",
  refunded: "환불",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: "무통장 입금",
  card: "카드 결제",
};

export const RECEIPT_TYPE_LABELS: Record<ReceiptType, string> = {
  none: "필요 없음",
  tax_invoice: "세금계산서",
  cash_receipt: "현금영수증",
};

/** 무통장 입금 기한 (이용안내: 7일 이내 입금) */
export const PAYMENT_DUE_DAYS = 7;

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  parcel: "택배",
  pickup: "방문 수령",
};
