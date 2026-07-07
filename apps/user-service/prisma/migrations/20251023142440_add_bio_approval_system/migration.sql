-- CreateEnum
CREATE TYPE "public"."bio_approval_statuses" AS ENUM ('APPROVED', 'PENDING', 'REJECTED');

-- AlterTable
ALTER TABLE "public"."profiles" ADD COLUMN     "bioApprovalStatus" "public"."bio_approval_statuses" NOT NULL DEFAULT 'APPROVED',
ADD COLUMN     "pendingBio" TEXT;
