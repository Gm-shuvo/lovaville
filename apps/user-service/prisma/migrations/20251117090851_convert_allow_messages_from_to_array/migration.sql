/*
  Warnings:

  - Changed the column `allowMessagesFrom` on the `profiles` table from a scalar field to a list field.
  - Changed the column `showAge` default from false to true.

*/

-- Step 1: Create a new temporary column for the array
ALTER TABLE "public"."profiles"
ADD COLUMN "allowMessagesFrom_new" "public"."message_permissions"[] DEFAULT ARRAY['EVERYONE']::"public"."message_permissions"[];

-- Step 2: Migrate existing data - convert single value to array
UPDATE "public"."profiles"
SET "allowMessagesFrom_new" = ARRAY["allowMessagesFrom"]::"public"."message_permissions"[]
WHERE "allowMessagesFrom" IS NOT NULL;

-- Step 3: Drop the old column
ALTER TABLE "public"."profiles"
DROP COLUMN "allowMessagesFrom";

-- Step 4: Rename the new column to the original name
ALTER TABLE "public"."profiles"
RENAME COLUMN "allowMessagesFrom_new" TO "allowMessagesFrom";

-- Step 5: Update showAge default value
ALTER TABLE "public"."profiles"
ALTER COLUMN "showAge" SET DEFAULT true;
