-- CreateEnum
CREATE TYPE "message_permissions" AS ENUM ('EVERYONE', 'FRIENDS_ONLY', 'VERIFIED_ONLY', 'NONE');

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "allowMessagesFrom" "message_permissions" NOT NULL DEFAULT 'EVERYONE',
ADD COLUMN     "showOnlineStatus" BOOLEAN NOT NULL DEFAULT true;
