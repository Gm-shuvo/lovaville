-- AlterTable
ALTER TABLE "public"."typing_indicators" ALTER COLUMN "expiresAt" SET DEFAULT NOW() + INTERVAL '10 seconds';

-- CreateTable
CREATE TABLE "public"."winks" (
    "id" TEXT NOT NULL,
    "fromUserId" TEXT NOT NULL,
    "toUserId" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "winks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "winks_toUserId_isRead_createdAt_idx" ON "public"."winks"("toUserId", "isRead", "createdAt");

-- CreateIndex
CREATE INDEX "winks_fromUserId_createdAt_idx" ON "public"."winks"("fromUserId", "createdAt");

-- CreateIndex
CREATE INDEX "winks_createdAt_idx" ON "public"."winks"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "winks_fromUserId_toUserId_key" ON "public"."winks"("fromUserId", "toUserId");
