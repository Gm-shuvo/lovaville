-- CreateEnum
CREATE TYPE "public"."validation_queue_statuses" AS ENUM ('WAITING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "public"."validation_queue" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "public"."validation_queue_statuses" NOT NULL DEFAULT 'WAITING',
    "wherebyMeetingId" TEXT,
    "wherebyRoomUrl" TEXT,
    "wherebyHostUrl" TEXT,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "adminId" TEXT,
    "adminNotes" TEXT,

    CONSTRAINT "validation_queue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."admin_availability" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_availability_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "validation_queue_userId_key" ON "public"."validation_queue"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "validation_queue_wherebyMeetingId_key" ON "public"."validation_queue"("wherebyMeetingId");

-- CreateIndex
CREATE INDEX "validation_queue_status_requestedAt_idx" ON "public"."validation_queue"("status", "requestedAt");

-- CreateIndex
CREATE INDEX "validation_queue_userId_idx" ON "public"."validation_queue"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "admin_availability_adminId_key" ON "public"."admin_availability"("adminId");
