-- CreateEnum
CREATE TYPE "public"."AdminConversationCategory" AS ENUM ('SUPPORT', 'BUG_REPORT', 'SUGGESTION', 'BILLING', 'ACCOUNT', 'CONTENT', 'OTHER');

-- CreateEnum
CREATE TYPE "public"."AdminConversationStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'WAITING_USER', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "public"."AdminConversationPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- AlterTable
ALTER TABLE "public"."conversations" ADD COLUMN     "category" TEXT;

-- AlterTable
ALTER TABLE "public"."typing_indicators" ALTER COLUMN "expiresAt" SET DEFAULT NOW() + INTERVAL '10 seconds';

-- CreateTable
CREATE TABLE "public"."admin_conversations" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "adminId" TEXT,
    "userId" TEXT NOT NULL,
    "category" "public"."AdminConversationCategory" NOT NULL,
    "status" "public"."AdminConversationStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "public"."AdminConversationPriority" NOT NULL DEFAULT 'MEDIUM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "admin_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_conversations_conversationId_key" ON "public"."admin_conversations"("conversationId");

-- CreateIndex
CREATE INDEX "admin_conversations_status_createdAt_idx" ON "public"."admin_conversations"("status", "createdAt");

-- CreateIndex
CREATE INDEX "admin_conversations_category_status_idx" ON "public"."admin_conversations"("category", "status");

-- CreateIndex
CREATE INDEX "admin_conversations_adminId_status_idx" ON "public"."admin_conversations"("adminId", "status");

-- CreateIndex
CREATE INDEX "admin_conversations_userId_idx" ON "public"."admin_conversations"("userId");

-- CreateIndex
CREATE INDEX "conversations_category_idx" ON "public"."conversations"("category");

-- AddForeignKey
ALTER TABLE "public"."admin_conversations" ADD CONSTRAINT "admin_conversations_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "public"."conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
