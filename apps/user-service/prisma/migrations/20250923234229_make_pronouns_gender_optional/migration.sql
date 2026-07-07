-- AlterTable
ALTER TABLE "public"."users" ALTER COLUMN "gender" DROP NOT NULL,
ALTER COLUMN "gender" SET DEFAULT '',
ALTER COLUMN "pronouns" SET DEFAULT '';
