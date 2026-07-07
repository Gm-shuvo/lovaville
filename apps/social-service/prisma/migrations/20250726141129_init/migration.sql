-- CreateEnum
CREATE TYPE "RelationshipType" AS ENUM ('FOLLOW', 'FRIEND', 'BLOCK');

-- CreateEnum
CREATE TYPE "RelationshipStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED');

-- CreateTable
CREATE TABLE "user_relationships" (
    "id" TEXT NOT NULL,
    "fromUserId" TEXT NOT NULL,
    "toUserId" TEXT NOT NULL,
    "type" "RelationshipType" NOT NULL,
    "status" "RelationshipStatus" NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_relationships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_social_stats" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "friendsCount" INTEGER NOT NULL DEFAULT 0,
    "followersCount" INTEGER NOT NULL DEFAULT 0,
    "followingCount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_social_stats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mutual_friends_cache" (
    "id" TEXT NOT NULL,
    "userId1" TEXT NOT NULL,
    "userId2" TEXT NOT NULL,
    "mutualIds" TEXT[],
    "count" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mutual_friends_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_relationships_fromUserId_type_status_idx" ON "user_relationships"("fromUserId", "type", "status");

-- CreateIndex
CREATE INDEX "user_relationships_toUserId_type_status_idx" ON "user_relationships"("toUserId", "type", "status");

-- CreateIndex
CREATE INDEX "user_relationships_fromUserId_toUserId_idx" ON "user_relationships"("fromUserId", "toUserId");

-- CreateIndex
CREATE INDEX "user_relationships_status_createdAt_idx" ON "user_relationships"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "user_relationships_fromUserId_toUserId_type_key" ON "user_relationships"("fromUserId", "toUserId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "user_social_stats_userId_key" ON "user_social_stats"("userId");

-- CreateIndex
CREATE INDEX "user_social_stats_userId_idx" ON "user_social_stats"("userId");

-- CreateIndex
CREATE INDEX "mutual_friends_cache_userId1_idx" ON "mutual_friends_cache"("userId1");

-- CreateIndex
CREATE INDEX "mutual_friends_cache_userId2_idx" ON "mutual_friends_cache"("userId2");

-- CreateIndex
CREATE INDEX "mutual_friends_cache_expiresAt_idx" ON "mutual_friends_cache"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "mutual_friends_cache_userId1_userId2_key" ON "mutual_friends_cache"("userId1", "userId2");
