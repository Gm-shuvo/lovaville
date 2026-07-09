-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN     "fullName" TEXT,
ADD COLUMN     "nickname" TEXT,
ALTER COLUMN "firstName" DROP NOT NULL,
ALTER COLUMN "lastName" DROP NOT NULL;
