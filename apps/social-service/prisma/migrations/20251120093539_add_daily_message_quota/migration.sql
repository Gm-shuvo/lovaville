-- AlterTable
ALTER TABLE "public"."typing_indicators" ALTER COLUMN "expiresAt" SET DEFAULT NOW() + INTERVAL '10 seconds';

-- CreateTable
CREATE TABLE "public"."daily_message_quotas" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "messageCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_message_quotas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "daily_message_quotas_userId_date_idx" ON "public"."daily_message_quotas"("userId", "date");

-- CreateIndex
CREATE INDEX "daily_message_quotas_date_idx" ON "public"."daily_message_quotas"("date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_message_quotas_userId_date_key" ON "public"."daily_message_quotas"("userId", "date");
