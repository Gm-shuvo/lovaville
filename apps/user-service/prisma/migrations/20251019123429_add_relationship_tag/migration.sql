-- CreateEnum
CREATE TYPE "public"."relationship_tag_statuses" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "public"."relationship_tags" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "partnerUserId" TEXT NOT NULL,
    "status" "public"."relationship_tag_statuses" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "relationship_tags_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "relationship_tags_partnerUserId_idx" ON "public"."relationship_tags"("partnerUserId");

-- CreateIndex
CREATE INDEX "relationship_tags_status_idx" ON "public"."relationship_tags"("status");

-- CreateIndex
CREATE UNIQUE INDEX "relationship_tags_userId_partnerUserId_key" ON "public"."relationship_tags"("userId", "partnerUserId");
