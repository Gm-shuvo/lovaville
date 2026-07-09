-- CreateEnum
CREATE TYPE "ModerationDecision" AS ENUM ('APPROVED', 'REJECTED', 'FLAGGED', 'PENDING');

-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "ModerationReason" AS ENUM ('HATE_SPEECH', 'HARASSMENT', 'VIOLENCE', 'SELF_HARM', 'SEXUAL_CONTENT', 'SPAM', 'MISINFORMATION', 'IMPERSONATION', 'PRIVACY_VIOLATION', 'COPYRIGHT', 'INAPPROPRIATE_LANGUAGE', 'OFF_TOPIC', 'OTHER');

-- AlterTable
ALTER TABLE "comments" ADD COLUMN     "moderationId" TEXT,
ADD COLUMN     "moderationStatus" "ModerationStatus" NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "moderationId" TEXT,
ADD COLUMN     "moderationStatus" "ModerationStatus" NOT NULL DEFAULT 'PENDING';

-- CreateTable
CREATE TABLE "content_moderation" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" "ModerationStatus" NOT NULL DEFAULT 'PENDING',
    "decision" "ModerationDecision" NOT NULL DEFAULT 'PENDING',
    "confidence" DOUBLE PRECISION,
    "reasons" "ModerationReason"[],
    "explanation" TEXT,
    "flaggedCategories" TEXT[],
    "suggestedAction" TEXT,
    "reviewRequired" BOOLEAN NOT NULL DEFAULT false,
    "moderatedBy" TEXT,
    "moderatedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "aiProvider" TEXT,
    "aiModel" TEXT,
    "processingTime" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_moderation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moderation_appeals" (
    "id" TEXT NOT NULL,
    "moderationId" TEXT NOT NULL,
    "appealerId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewDecision" TEXT,
    "reviewNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "moderation_appeals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "content_moderation_contentId_contentType_idx" ON "content_moderation"("contentId", "contentType");

-- CreateIndex
CREATE INDEX "content_moderation_status_decision_idx" ON "content_moderation"("status", "decision");

-- CreateIndex
CREATE INDEX "content_moderation_authorId_createdAt_idx" ON "content_moderation"("authorId", "createdAt");

-- CreateIndex
CREATE INDEX "content_moderation_reviewRequired_idx" ON "content_moderation"("reviewRequired");

-- CreateIndex
CREATE INDEX "moderation_appeals_moderationId_idx" ON "moderation_appeals"("moderationId");

-- CreateIndex
CREATE INDEX "moderation_appeals_appealerId_createdAt_idx" ON "moderation_appeals"("appealerId", "createdAt");

-- CreateIndex
CREATE INDEX "moderation_appeals_status_idx" ON "moderation_appeals"("status");

-- AddForeignKey
ALTER TABLE "moderation_appeals" ADD CONSTRAINT "moderation_appeals_moderationId_fkey" FOREIGN KEY ("moderationId") REFERENCES "content_moderation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
