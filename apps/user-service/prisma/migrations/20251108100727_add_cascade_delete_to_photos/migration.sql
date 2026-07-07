-- DropForeignKey
ALTER TABLE "public"."photos" DROP CONSTRAINT "photos_userId_fkey";

-- AddForeignKey
ALTER TABLE "public"."photos" ADD CONSTRAINT "photos_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."profiles"("userId") ON DELETE CASCADE ON UPDATE CASCADE;
