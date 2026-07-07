-- CreateEnum
CREATE TYPE "public"."private_album_access_statuses" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "public"."photo_album_types" AS ENUM ('PUBLIC', 'PRIVATE');

-- AlterTable
ALTER TABLE "public"."photos" ADD COLUMN     "albumType" "public"."photo_album_types" NOT NULL DEFAULT 'PUBLIC';

-- CreateTable
CREATE TABLE "public"."private_album_access_requests" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "status" "public"."private_album_access_statuses" NOT NULL DEFAULT 'PENDING',
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "private_album_access_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."private_album_accesses" (
    "id" TEXT NOT NULL,
    "grantedTo" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "private_album_accesses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "private_album_access_requests_ownerId_status_idx" ON "public"."private_album_access_requests"("ownerId", "status");

-- CreateIndex
CREATE INDEX "private_album_access_requests_requesterId_status_idx" ON "public"."private_album_access_requests"("requesterId", "status");

-- CreateIndex
CREATE INDEX "private_album_access_requests_status_createdAt_idx" ON "public"."private_album_access_requests"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "private_album_access_requests_requesterId_ownerId_key" ON "public"."private_album_access_requests"("requesterId", "ownerId");

-- CreateIndex
CREATE INDEX "private_album_accesses_ownerId_idx" ON "public"."private_album_accesses"("ownerId");

-- CreateIndex
CREATE INDEX "private_album_accesses_grantedTo_idx" ON "public"."private_album_accesses"("grantedTo");

-- CreateIndex
CREATE UNIQUE INDEX "private_album_accesses_grantedTo_ownerId_key" ON "public"."private_album_accesses"("grantedTo", "ownerId");

-- CreateIndex
CREATE INDEX "photos_userId_albumType_idx" ON "public"."photos"("userId", "albumType");
