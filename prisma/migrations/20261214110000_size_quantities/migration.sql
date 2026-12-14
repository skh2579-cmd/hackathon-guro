-- 사이즈별 수량 (견적, 주문 작업 항목)

-- AlterTable
ALTER TABLE "quote_requests" ADD COLUMN     "size_quantities" JSONB;

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "size_quantities" JSONB;
