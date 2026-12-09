-- AlterEnum
ALTER TYPE "AssetType" ADD VALUE 'attachment';

-- AlterTable
ALTER TABLE "design_assets" ADD COLUMN     "quote_id" TEXT;

-- CreateIndex
CREATE INDEX "design_assets_quote_id_idx" ON "design_assets"("quote_id");

-- AddForeignKey
ALTER TABLE "design_assets" ADD CONSTRAINT "design_assets_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quote_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
