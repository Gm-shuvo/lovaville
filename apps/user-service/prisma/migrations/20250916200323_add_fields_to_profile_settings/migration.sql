-- AlterTable
ALTER TABLE "public"."profiles" ADD COLUMN     "showGenderIdentity" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showLibidoLevel" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "showLookingFor" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showRelationshipStatus" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showSexualOrientation" BOOLEAN NOT NULL DEFAULT true;
