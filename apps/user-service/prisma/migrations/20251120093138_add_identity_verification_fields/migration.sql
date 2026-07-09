-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN     "identityVerificationMethod" TEXT,
ADD COLUMN     "identityVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "identityVerifiedAt" TIMESTAMP(3);
