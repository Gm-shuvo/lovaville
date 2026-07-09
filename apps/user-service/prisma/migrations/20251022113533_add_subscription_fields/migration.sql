-- CreateEnum
CREATE TYPE "subscription_statuses" AS ENUM ('FREE', 'ACTIVE', 'EXPIRED');

-- CreateEnum
CREATE TYPE "subscription_plans" AS ENUM ('MONTHLY', 'QUARTERLY', 'YEARLY');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "subscriptionStatus" "subscription_statuses" NOT NULL DEFAULT 'FREE',
ADD COLUMN     "subscriptionPlan" "subscription_plans",
ADD COLUMN     "currentPeriodEnd" TIMESTAMP(3),
ADD COLUMN     "stripeCustomerId" TEXT,
ADD COLUMN     "stripeSubscriptionId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "users_stripeCustomerId_key" ON "users"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "users_stripeSubscriptionId_key" ON "users"("stripeSubscriptionId");

-- CreateIndex
CREATE INDEX "users_stripeCustomerId_idx" ON "users"("stripeCustomerId");

-- CreateIndex
CREATE INDEX "users_stripeSubscriptionId_idx" ON "users"("stripeSubscriptionId");
