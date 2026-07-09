-- CreateEnum
CREATE TYPE "AdminVideoStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateTable
CREATE TABLE "admin_videos" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "videoUrl" TEXT NOT NULL,
    "videoFileKey" TEXT NOT NULL,
    "thumbnailUrl" TEXT,
    "thumbnailFileKey" TEXT,
    "status" "AdminVideoStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "createdBy" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "videoDurationSec" INTEGER NOT NULL,
    "videoWidth" INTEGER NOT NULL,
    "videoHeight" INTEGER NOT NULL,
    "videoAspectRatio" DOUBLE PRECISION NOT NULL,
    "videoSizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_videos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_videos_status_publishedAt_idx" ON "admin_videos"("status", "publishedAt" DESC);

-- CreateIndex
CREATE INDEX "admin_videos_createdBy_createdAt_idx" ON "admin_videos"("createdBy", "createdAt" DESC);

-- Optional partial index optimized for homepage published feed queries
CREATE INDEX "admin_videos_published_partial_idx"
ON "admin_videos" ("publishedAt" DESC)
WHERE "status" = 'PUBLISHED';
