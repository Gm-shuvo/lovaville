-- CreateTable
CREATE TABLE "public"."profile_reports" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reportedUserId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "adminId" TEXT,
    "adminNotes" TEXT,
    "rejectionReason" TEXT,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "profile_reports_status_createdAt_idx" ON "public"."profile_reports"("status", "createdAt");

-- CreateIndex
CREATE INDEX "profile_reports_reportedUserId_idx" ON "public"."profile_reports"("reportedUserId");

-- CreateIndex
CREATE UNIQUE INDEX "profile_reports_reporterId_reportedUserId_key" ON "public"."profile_reports"("reporterId", "reportedUserId");

-- AddForeignKey
ALTER TABLE "public"."profile_reports" ADD CONSTRAINT "profile_reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."profile_reports" ADD CONSTRAINT "profile_reports_reportedUserId_fkey" FOREIGN KEY ("reportedUserId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."profile_reports" ADD CONSTRAINT "profile_reports_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
