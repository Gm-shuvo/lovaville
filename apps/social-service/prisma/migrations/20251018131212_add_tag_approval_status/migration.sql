-- CreateEnum
CREATE TYPE "public"."TagStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "public"."post_tags" ADD COLUMN     "respondedAt" TIMESTAMP(3),
ADD COLUMN     "status" "public"."TagStatus" NOT NULL DEFAULT 'PENDING_APPROVAL';

-- AlterTable
ALTER TABLE "public"."typing_indicators" ALTER COLUMN "expiresAt" SET DEFAULT NOW() + INTERVAL '10 seconds';

-- CreateIndex
CREATE INDEX "post_tags_status_idx" ON "public"."post_tags"("status");
