-- AlterTable
ALTER TABLE "users" ALTER COLUMN "isActive" DROP NOT NULL,
ALTER COLUMN "isActive" SET DEFAULT false;
