-- DropForeignKey
ALTER TABLE "public"."profiles" DROP CONSTRAINT "profiles_userId_fkey";

-- CreateTable
CREATE TABLE "public"."user_deletion_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "deletedBy" TEXT NOT NULL,
    "deletionReason" TEXT,
    "deletionType" TEXT NOT NULL DEFAULT 'user-requested',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_deletion_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_deletion_logs_userId_idx" ON "public"."user_deletion_logs"("userId");

-- CreateIndex
CREATE INDEX "user_deletion_logs_deletedBy_idx" ON "public"."user_deletion_logs"("deletedBy");

-- CreateIndex
CREATE INDEX "user_deletion_logs_createdAt_idx" ON "public"."user_deletion_logs"("createdAt");

-- AddForeignKey
ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
