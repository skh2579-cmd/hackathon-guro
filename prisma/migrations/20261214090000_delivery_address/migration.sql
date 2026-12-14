-- 받는 방법·배송지: 견적(선택 입력)과 주문, 주문 송장번호

-- CreateEnum
CREATE TYPE "DeliveryMethod" AS ENUM ('parcel', 'pickup');

-- AlterTable
ALTER TABLE "quote_requests" ADD COLUMN     "delivery_method" "DeliveryMethod" NOT NULL DEFAULT 'parcel',
ADD COLUMN     "recipient_name" TEXT,
ADD COLUMN     "recipient_phone" TEXT,
ADD COLUMN     "postal_code" TEXT,
ADD COLUMN     "address" TEXT,
ADD COLUMN     "address_detail" TEXT,
ADD COLUMN     "delivery_memo" TEXT;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "delivery_method" "DeliveryMethod" NOT NULL DEFAULT 'parcel',
ADD COLUMN     "recipient_name" TEXT,
ADD COLUMN     "recipient_phone" TEXT,
ADD COLUMN     "postal_code" TEXT,
ADD COLUMN     "address" TEXT,
ADD COLUMN     "address_detail" TEXT,
ADD COLUMN     "delivery_memo" TEXT,
ADD COLUMN     "tracking_number" TEXT;
