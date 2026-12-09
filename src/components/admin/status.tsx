import type { DesignStatus, InquiryStatus, OrderStatus, QuoteStatus } from "@/generated/prisma/enums";
import { DESIGN_STATUS_LABELS, INQUIRY_STATUS_LABELS, ORDER_STATUS_LABELS, QUOTE_STATUS_LABELS } from "@/constants/statuses";
import { Badge } from "./ui";

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  const tone = status === "received" ? "accent" : status === "rejected" ? "muted" : status === "converted" ? "default" : status === "approved" ? "default" : "muted";
  return <Badge tone={tone}>{QUOTE_STATUS_LABELS[status]}</Badge>;
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const tone = status === "cancelled" ? "danger" : status === "shipped" ? "muted" : status === "printing" || status === "waiting" ? "accent" : "default";
  return <Badge tone={tone}>{ORDER_STATUS_LABELS[status]}</Badge>;
}

export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  return <Badge tone={status === "new" ? "accent" : status === "closed" ? "muted" : "default"}>{INQUIRY_STATUS_LABELS[status]}</Badge>;
}

export function DesignStatusBadge({ status }: { status: DesignStatus }) {
  return <Badge tone={status === "approved" ? "default" : status === "submitted" ? "accent" : "muted"}>{DESIGN_STATUS_LABELS[status]}</Badge>;
}

export const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
