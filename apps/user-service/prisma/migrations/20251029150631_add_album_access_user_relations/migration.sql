-- AddForeignKey
ALTER TABLE "public"."private_album_access_requests" ADD CONSTRAINT "private_album_access_requests_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."private_album_access_requests" ADD CONSTRAINT "private_album_access_requests_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."private_album_accesses" ADD CONSTRAINT "private_album_accesses_grantedTo_fkey" FOREIGN KEY ("grantedTo") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."private_album_accesses" ADD CONSTRAINT "private_album_accesses_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
