-- CreateEnum
CREATE TYPE "public"."access_durations" AS ENUM ('HOURS_24', 'HOURS_48', 'WEEK_1', 'MONTH_1', 'PERMANENT');

-- AlterTable
ALTER TABLE "public"."private_album_accesses" ADD COLUMN     "duration" "public"."access_durations" NOT NULL DEFAULT 'PERMANENT',
ADD COLUMN     "expiresAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "private_album_accesses_expiresAt_idx" ON "public"."private_album_accesses"("expiresAt");
