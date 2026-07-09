-- AlterTable
ALTER TABLE "public"."typing_indicators" ALTER COLUMN "expiresAt" SET DEFAULT NOW() + INTERVAL '10 seconds';

-- CreateTable
CREATE TABLE "public"."ratings" (
    "id" TEXT NOT NULL,
    "ratedUserId" TEXT NOT NULL,
    "raterUserId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ratings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ratings_ratedUserId_createdAt_idx" ON "public"."ratings"("ratedUserId", "createdAt");

-- CreateIndex
CREATE INDEX "ratings_raterUserId_createdAt_idx" ON "public"."ratings"("raterUserId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ratings_ratedUserId_raterUserId_key" ON "public"."ratings"("ratedUserId", "raterUserId");
