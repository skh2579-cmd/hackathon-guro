-- AlterTable: 고객 안내 메시지 (고객 마이페이지·견적 메일에 표시)
ALTER TABLE "quote_requests" ADD COLUMN "customer_note" TEXT;
