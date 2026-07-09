import { Profile } from '@app/common/client';
import { z } from 'zod';

export const MessagePermissionEnum = z.enum([
  'EVERYONE',
  'MAN',
  'WOMAN',
  'TRANS_MAN',
  'TRANS_WOMAN',
  'NON_BINARY',
  'GENDERFLUID',
  'AGENDER',
  'GENDERQUEER',
  'TRAV_MALE_CROSS_DRESSER',
  'NONE'
]);

// Gender identity enum matching backend
export const GenderIdentityEnum = z.enum([
  'MAN',
  'WOMAN',
  'TRANS_MAN',
  'TRANS_WOMAN',
  'NON_BINARY',
  'GENDERFLUID',
  'AGENDER',
  'GENDERQUEER',
  'TRAV_MALE_CROSS_DRESSER'
]);

// Sexual orientation enum matching backend
export const SexualOrientationEnum = z.enum([
  'STRAIGHT',
  'GAY',
  'LESBIAN',
  'BISEXUAL',
  'PANSEXUAL',
  'QUEER',
  'DEMISEXUAL',
  'ASEXUAL'
]);

// Relationship status enum matching backend
export const RelationshipStatusEnum = z.enum([
  'SINGLE',
  'COUPLE_MARRIED',
  'OPEN_RELATIONSHIP',
  'POLYAMOROUS'
]);

// Looking for enum matching backend
export const LookingForEnum = z.enum([
  'DONT_KNOW_EXPLORING',
  'LOVER_LONG_TERM_RELATIONSHIP',
  'EXPLORING_OPTIONS',
  'ONE_NIGHT_STAND',
  'SWINGERS',
  'ADVENTURE_PARTNERS',
  'ACTIVITY_HOBBY_PARTNERS',
  'CASUAL_DATING',
  'FRIENDS',
  'FRIENDS_WITH_BENEFITS',
  'KINKY_GAMES_BDSM',
  'NETWORKING',
  'OPEN_RELATIONSHIP',
  'POLYAMOROUS_CONNECTIONS',
  'SOCIAL_EVENTS',
  'TRAVEL_COMPANIONS',
  'PREFER_NOT_TO_SAY'
]);

// Libido level enum matching backend
export const LibidoLevelEnum = z.enum([
  'ASEXUAL_HUMAN',
  'VERY_LOW_PANDA',
  'LOW_SLOTH',
  'MILD_BARN_OWL',
  'MODERATE_GOAT',
  'HIGH_WHITE_TAILED_DEER',
  'VERY_HIGH_BOTTLENOSE_DOLPHIN',
  'DEATH_DRIVE_ANTECHINUS'
]);

/**
 * Initial profile setup validation schema
 * Required fields for completing profile setup
 */
export const initialProfileSchema = z.object({
  profilePictureUrl: z
    .string()
    .optional()
    .refine((val) => !val || val.trim() === '' || z.string().url().safeParse(val).success, {
      message: 'Please enter a valid URL for profile picture'
    }),
  coverPictureUrl: z
    .string()
    .optional()
    .refine((val) => !val || val.trim() === '' || z.string().url().safeParse(val).success, {
      message: 'Please enter a valid URL for cover picture'
    }),
  bio: z
    .string()
    .min(1, 'Bio is required')
    .min(10, 'Bio must be at least 10 characters long')
    .max(500, 'Bio must be less than 500 characters'),
  location: z
    .string()
    .min(1, 'Location is required')
    .min(2, 'Location must be at least 2 characters long')
    .max(100, 'Location must be less than 100 characters'),
  showLocation: z.boolean(),
  showAge: z.boolean(),
  searchable: z.boolean(),
  showOnlineStatus: z.boolean(),
  allowMessagesFrom: z.array(MessagePermissionEnum).min(1, 'Please select at least one option'),

  // New required fields
  genderIdentity: GenderIdentityEnum,
  sexualOrientation: SexualOrientationEnum,
  relationshipStatus: RelationshipStatusEnum,
  lookingFor: z.array(LookingForEnum).min(1, 'Please select at least one option'),
  libidoLevel: LibidoLevelEnum,

  // Privacy settings for new fields
  showGenderIdentity: z.boolean(),
  showSexualOrientation: z.boolean(),
  showRelationshipStatus: z.boolean(),
  showLookingFor: z.boolean(),
  showLibidoLevel: z.boolean(),
});

/**
 * Update profile validation schema
 * All fields optional for updates
 */
export const updateProfileSchema = z.object({
  profilePictureUrl: z
    .string()
    .optional()
    .refine((val) => !val || val.trim() === '' || z.string().url().safeParse(val).success, {
      message: 'Please enter a valid URL for profile picture'
    }),
  coverPictureUrl: z
    .string()
    .optional()
    .refine((val) => !val || val.trim() === '' || z.string().url().safeParse(val).success, {
      message: 'Please enter a valid URL for cover picture'
    }),
  bio: z
    .string()
    .min(10, 'Bio must be at least 10 characters long')
    .max(500, 'Bio must be less than 500 characters')
    .optional(),
  location: z
    .string()
    .min(2, 'Location must be at least 2 characters long')
    .max(100, 'Location must be less than 100 characters')
    .optional(),
  showLocation: z.boolean().optional(),
  showAge: z.boolean().optional(),
  searchable: z.boolean().optional(),
  showOnlineStatus: z.boolean().optional(),
  allowMessagesFrom: z.array(MessagePermissionEnum).optional(),

  // New optional fields for updates
  genderIdentity: GenderIdentityEnum.optional(),
  sexualOrientation: SexualOrientationEnum.optional(),
  relationshipStatus: RelationshipStatusEnum.optional(),
  lookingFor: z.array(LookingForEnum).optional(),
  libidoLevel: LibidoLevelEnum.optional(),

  // Privacy settings for new fields
  showGenderIdentity: z.boolean().optional(),
  showSexualOrientation: z.boolean().optional(),
  showRelationshipStatus: z.boolean().optional(),
  showLookingFor: z.boolean().optional(),
  showLibidoLevel: z.boolean().optional(),
});

// Type exports
export type InitialProfileFormData = z.infer<typeof initialProfileSchema>;
export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
export type MessagePermission = z.infer<typeof MessagePermissionEnum>;

// Helper function to check if profile is complete
export const isProfileComplete = (profile: Profile): boolean => {
  if (!profile) return false;

  // Check required fields for a complete profile
  return !!(
    profile.bio &&
    profile.location &&
    profile.bio.length >= 10
  );
};

// Profile completion percentage
export const getProfileCompletionPercentage = (profile: Profile): number => {
  if (!profile) return 0;

  const fields = [
    profile.bio,
    profile.location,
    profile.profilePictureUrl,
    profile.coverPictureUrl,
  ];

  const completedFields = fields.filter(field => field && field.length > 0).length;
  return Math.round((completedFields / fields.length) * 100);
};
