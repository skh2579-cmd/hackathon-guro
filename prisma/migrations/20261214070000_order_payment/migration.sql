-- 무통장 입금 관리: 주문 결제 상태·입금 정보·증빙 요청

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('pending', 'paid', 'refunded');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('bank_transfer', 'card');

-- CreateEnum
CREATE TYPE "ReceiptType" AS ENUM ('none', 'tax_invoice', 'cash_receipt');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "depositor_name" TEXT,
ADD COLUMN     "paid_amount" INTEGER,
ADD COLUMN     "paid_at" TIMESTAMP(3),
ADD COLUMN     "payment_method" "PaymentMethod" NOT NULL DEFAULT 'bank_transfer',
ADD COLUMN     "payment_status" "PaymentStatus" NOT NULL DEFAULT 'pending',
ADD COLUMN     "receipt_info" TEXT,
ADD COLUMN     "receipt_issued_at" TIMESTAMP(3),
ADD COLUMN     "receipt_type" "ReceiptType" NOT NULL DEFAULT 'none';

-- CreateIndex
CREATE INDEX "orders_payment_status_idx" ON "orders"("payment_status");
