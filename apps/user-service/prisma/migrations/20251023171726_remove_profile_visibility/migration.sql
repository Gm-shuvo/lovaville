/*
  Warnings:

  - You are about to drop the column `profileVisibility` on the `profiles` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."profiles" DROP COLUMN "profileVisibility";

-- DropEnum
DROP TYPE "public"."profile_visibilities";
