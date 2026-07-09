/*
  Warnings:

  - The values [FRIENDS_ONLY,VERIFIED_ONLY] on the enum `message_permissions` will be removed. If these variants are still used in the database, this will fail.

  Migration Strategy:
  - FRIENDS_ONLY → EVERYONE (convert to allow all, feature removed)
  - VERIFIED_ONLY → EVERYONE (convert to allow all, feature removed)
  - EVERYONE → EVERYONE (unchanged)
  - NONE → NONE (unchanged)
*/

-- Step 1: Migrate existing data to compatible values
UPDATE "public"."profiles"
SET "allowMessagesFrom" = 'EVERYONE'
WHERE "allowMessagesFrom" IN ('FRIENDS_ONLY', 'VERIFIED_ONLY');

-- Step 2: AlterEnum with new gender-based values
BEGIN;
CREATE TYPE "public"."message_permissions_new" AS ENUM ('EVERYONE', 'MAN', 'WOMAN', 'TRANS_MAN', 'TRANS_WOMAN', 'NON_BINARY', 'GENDERFLUID', 'AGENDER', 'GENDERQUEER', 'TRAV_MALE_CROSS_DRESSER', 'NONE');
ALTER TABLE "public"."profiles" ALTER COLUMN "allowMessagesFrom" DROP DEFAULT;
ALTER TABLE "public"."profiles" ALTER COLUMN "allowMessagesFrom" TYPE "public"."message_permissions_new" USING ("allowMessagesFrom"::text::"public"."message_permissions_new");
ALTER TYPE "public"."message_permissions" RENAME TO "message_permissions_old";
ALTER TYPE "public"."message_permissions_new" RENAME TO "message_permissions";
DROP TYPE "public"."message_permissions_old";
ALTER TABLE "public"."profiles" ALTER COLUMN "allowMessagesFrom" SET DEFAULT 'EVERYONE';
COMMIT;
