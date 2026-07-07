-- CreateEnum
CREATE TYPE "profile_visibilities" AS ENUM ('PUBLIC', 'FRIENDS', 'PRIVATE');

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "coverPictureUrl" TEXT,
ADD COLUMN     "lastActiveAt" TIMESTAMP(3),
ADD COLUMN     "location" TEXT,
ADD COLUMN     "profileViews" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "profileVisibility" "profile_visibilities" NOT NULL DEFAULT 'PUBLIC',
ADD COLUMN     "searchable" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showAge" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "showLocation" BOOLEAN NOT NULL DEFAULT true;
