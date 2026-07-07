-- CreateEnum
CREATE TYPE "public"."gender_identities" AS ENUM ('MAN', 'WOMAN', 'TRANS_MAN', 'TRANS_WOMAN', 'NON_BINARY', 'GENDERFLUID', 'AGENDER', 'GENDERQUEER', 'TRAV_MALE_CROSS_DRESSER');

-- CreateEnum
CREATE TYPE "public"."sexual_orientations" AS ENUM ('STRAIGHT', 'GAY', 'LESBIAN', 'BISEXUAL', 'PANSEXUAL', 'QUEER', 'DEMISEXUAL', 'ASEXUAL');

-- CreateEnum
CREATE TYPE "public"."relationship_statuses" AS ENUM ('SINGLE', 'COUPLE_MARRIED', 'OPEN_RELATIONSHIP', 'POLYAMOROUS');

-- CreateEnum
CREATE TYPE "public"."looking_for" AS ENUM ('DONT_KNOW_EXPLORING', 'LOVER_LONG_TERM_RELATIONSHIP', 'EXPLORING_OPTIONS', 'ONE_NIGHT_STAND', 'SWINGERS', 'ADVENTURE_PARTNERS', 'ACTIVITY_HOBBY_PARTNERS', 'CASUAL_DATING', 'FRIENDS', 'FRIENDS_WITH_BENEFITS', 'KINKY_GAMES_BDSM', 'NETWORKING', 'OPEN_RELATIONSHIP', 'POLYAMOROUS_CONNECTIONS', 'SOCIAL_EVENTS', 'TRAVEL_COMPANIONS', 'PREFER_NOT_TO_SAY');

-- CreateEnum
CREATE TYPE "public"."libido_levels" AS ENUM ('ASEXUAL_HUMAN', 'VERY_LOW_PANDA', 'LOW_SLOTH', 'MILD_BARN_OWL', 'MODERATE_GOAT', 'HIGH_WHITE_TAILED_DEER', 'VERY_HIGH_BOTTLENOSE_DOLPHIN', 'DEATH_DRIVE_ANTECHINUS');

-- AlterTable
ALTER TABLE "public"."profiles" ADD COLUMN     "genderIdentity" "public"."gender_identities",
ADD COLUMN     "libidoLevel" "public"."libido_levels",
ADD COLUMN     "lookingFor" "public"."looking_for"[],
ADD COLUMN     "relationshipStatus" "public"."relationship_statuses",
ADD COLUMN     "sexualOrientation" "public"."sexual_orientations";
