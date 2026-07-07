import {
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';

export enum MessagePermission {
  EVERYONE = 'EVERYONE',
  MAN = 'MAN',
  WOMAN = 'WOMAN',
  TRANS_MAN = 'TRANS_MAN',
  TRANS_WOMAN = 'TRANS_WOMAN',
  NON_BINARY = 'NON_BINARY',
  GENDERFLUID = 'GENDERFLUID',
  AGENDER = 'AGENDER',
  GENDERQUEER = 'GENDERQUEER',
  TRAV_MALE_CROSS_DRESSER = 'TRAV_MALE_CROSS_DRESSER',
  NONE = 'NONE',
}

export enum GenderIdentity {
  MAN = 'MAN',
  WOMAN = 'WOMAN',
  TRANS_MAN = 'TRANS_MAN',
  TRANS_WOMAN = 'TRANS_WOMAN',
  NON_BINARY = 'NON_BINARY',
  GENDERFLUID = 'GENDERFLUID',
  AGENDER = 'AGENDER',
  GENDERQUEER = 'GENDERQUEER',
  TRAV_MALE_CROSS_DRESSER = 'TRAV_MALE_CROSS_DRESSER',
}

export enum SexualOrientation {
  STRAIGHT = 'STRAIGHT',
  GAY = 'GAY',
  LESBIAN = 'LESBIAN',
  BISEXUAL = 'BISEXUAL',
  PANSEXUAL = 'PANSEXUAL',
  QUEER = 'QUEER',
  DEMISEXUAL = 'DEMISEXUAL',
  ASEXUAL = 'ASEXUAL',
}

export enum RelationshipStatus {
  SINGLE = 'SINGLE',
  COUPLE_MARRIED = 'COUPLE_MARRIED',
  OPEN_RELATIONSHIP = 'OPEN_RELATIONSHIP',
  POLYAMOROUS = 'POLYAMOROUS',
}

export enum LookingFor {
  DONT_KNOW_EXPLORING = 'DONT_KNOW_EXPLORING',
  LOVER_LONG_TERM_RELATIONSHIP = 'LOVER_LONG_TERM_RELATIONSHIP',
  EXPLORING_OPTIONS = 'EXPLORING_OPTIONS',
  ONE_NIGHT_STAND = 'ONE_NIGHT_STAND',
  SWINGERS = 'SWINGERS',
  ADVENTURE_PARTNERS = 'ADVENTURE_PARTNERS',
  ACTIVITY_HOBBY_PARTNERS = 'ACTIVITY_HOBBY_PARTNERS',
  CASUAL_DATING = 'CASUAL_DATING',
  FRIENDS = 'FRIENDS',
  FRIENDS_WITH_BENEFITS = 'FRIENDS_WITH_BENEFITS',
  KINKY_GAMES_BDSM = 'KINKY_GAMES_BDSM',
  NETWORKING = 'NETWORKING',
  OPEN_RELATIONSHIP = 'OPEN_RELATIONSHIP',
  POLYAMOROUS_CONNECTIONS = 'POLYAMOROUS_CONNECTIONS',
  SOCIAL_EVENTS = 'SOCIAL_EVENTS',
  TRAVEL_COMPANIONS = 'TRAVEL_COMPANIONS',
  PREFER_NOT_TO_SAY = 'PREFER_NOT_TO_SAY',
}

export enum LibidoLevel {
  ASEXUAL_HUMAN = 'ASEXUAL_HUMAN',
  VERY_LOW_PANDA = 'VERY_LOW_PANDA',
  LOW_SLOTH = 'LOW_SLOTH',
  MILD_BARN_OWL = 'MILD_BARN_OWL',
  MODERATE_GOAT = 'MODERATE_GOAT',
  HIGH_WHITE_TAILED_DEER = 'HIGH_WHITE_TAILED_DEER',
  VERY_HIGH_BOTTLENOSE_DOLPHIN = 'VERY_HIGH_BOTTLENOSE_DOLPHIN',
  DEATH_DRIVE_ANTECHINUS = 'DEATH_DRIVE_ANTECHINUS',
}

export enum BioApprovalStatus {
  APPROVED = 'APPROVED',
  PENDING = 'PENDING',
  REJECTED = 'REJECTED',
}

export interface Profile {
  id: string;
  userId: string;
  profilePictureUrl: string | null;
  coverPictureUrl: string | null;
  bio: string | null;
  location: string | null;
  showLocation: boolean;
  showAge: boolean;
  searchable: boolean;
  showOnlineStatus: boolean;
  allowMessagesFrom: MessagePermission[];
  lastActiveAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  profileViews: number;
  // New fields
  genderIdentity: GenderIdentity | null;
  sexualOrientation: SexualOrientation | null;
  relationshipStatus: RelationshipStatus | null;
  lookingFor: LookingFor[];
  libidoLevel: LibidoLevel | null;
  // Privacy settings for new fields
  showGenderIdentity: boolean;
  showSexualOrientation: boolean;
  showRelationshipStatus: boolean;
  showLookingFor: boolean;
  showLibidoLevel: boolean;
  // Bio approval system
  pendingBio: string | null;
  bioApprovalStatus: BioApprovalStatus;
}

export class CreateProfileDto implements Partial<Profile> {
  @IsUrl()
  @IsOptional()
  profilePictureUrl?: string;

  @IsUrl()
  @IsOptional()
  coverPictureUrl?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  bio?: string;

  @IsString()
  @IsOptional()
  location?: string;

  @IsBoolean()
  @IsOptional()
  showLocation?: boolean;

  @IsBoolean()
  @IsOptional()
  showAge?: boolean;

  @IsArray()
  @IsEnum(MessagePermission, { each: true })
  @IsOptional()
  allowMessagesFrom?: MessagePermission[];

  @IsBoolean()
  @IsOptional()
  showOnlineStatus?: boolean;

  @IsBoolean()
  @IsOptional()
  searchable?: boolean;

  @IsDate()
  @IsOptional()
  lastActiveAt?: Date;

  // New fields
  @IsEnum(GenderIdentity)
  @IsOptional()
  genderIdentity?: GenderIdentity;

  @IsEnum(SexualOrientation)
  @IsOptional()
  sexualOrientation?: SexualOrientation;

  @IsEnum(RelationshipStatus)
  @IsOptional()
  relationshipStatus?: RelationshipStatus;

  @IsArray()
  @IsEnum(LookingFor, { each: true })
  @IsOptional()
  lookingFor?: LookingFor[];

  @IsEnum(LibidoLevel)
  @IsOptional()
  libidoLevel?: LibidoLevel;

  // Privacy settings for new fields
  @IsBoolean()
  @IsOptional()
  showGenderIdentity?: boolean;

  @IsBoolean()
  @IsOptional()
  showSexualOrientation?: boolean;

  @IsBoolean()
  @IsOptional()
  showRelationshipStatus?: boolean;

  @IsBoolean()
  @IsOptional()
  showLookingFor?: boolean;

  @IsBoolean()
  @IsOptional()
  showLibidoLevel?: boolean;
}

export class UpdateProfileDto implements Partial<Profile> {
  @IsUrl()
  @IsOptional()
  profilePictureUrl?: string;

  @IsUrl()
  @IsOptional()
  coverPictureUrl?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  bio?: string;

  @IsString()
  @IsOptional()
  location?: string;

  @IsBoolean()
  @IsOptional()
  showLocation?: boolean;

  @IsBoolean()
  @IsOptional()
  showAge?: boolean;

  @IsArray()
  @IsEnum(MessagePermission, { each: true })
  @IsOptional()
  allowMessagesFrom?: MessagePermission[];

  @IsBoolean()
  @IsOptional()
  showOnlineStatus?: boolean;

  @IsBoolean()
  @IsOptional()
  searchable?: boolean;

  @IsDate()
  @IsOptional()
  lastActiveAt?: Date;

  // New fields
  @IsEnum(GenderIdentity)
  @IsOptional()
  genderIdentity?: GenderIdentity;

  @IsEnum(SexualOrientation)
  @IsOptional()
  sexualOrientation?: SexualOrientation;

  @IsEnum(RelationshipStatus)
  @IsOptional()
  relationshipStatus?: RelationshipStatus;

  @IsArray()
  @IsEnum(LookingFor, { each: true })
  @IsOptional()
  lookingFor?: LookingFor[];

  @IsEnum(LibidoLevel)
  @IsOptional()
  libidoLevel?: LibidoLevel;

  // Privacy settings for new fields
  @IsBoolean()
  @IsOptional()
  showGenderIdentity?: boolean;

  @IsBoolean()
  @IsOptional()
  showSexualOrientation?: boolean;

  @IsBoolean()
  @IsOptional()
  showRelationshipStatus?: boolean;

  @IsBoolean()
  @IsOptional()
  showLookingFor?: boolean;

  @IsBoolean()
  @IsOptional()
  showLibidoLevel?: boolean;
}

export class ProfileResponseDto {
  id!: string;
  userId!: string;
  profilePictureUrl?: string;
  coverPictureUrl?: string;
  bio?: string;
  location?: string;
  showLocation?: boolean;
  showAge?: boolean;
  searchable?: boolean;
  showOnlineStatus?: boolean;
  allowMessagesFrom?: MessagePermission[];
  lastActiveAt?: Date;
  createdAt!: Date;
  updatedAt!: Date;
  profileViews?: number;
  // New fields
  genderIdentity?: GenderIdentity;
  sexualOrientation?: SexualOrientation;
  relationshipStatus?: RelationshipStatus;
  lookingFor?: LookingFor[];
  libidoLevel?: LibidoLevel;
  // Privacy settings for new fields
  showGenderIdentity?: boolean;
  showSexualOrientation?: boolean;
  showRelationshipStatus?: boolean;
  showLookingFor?: boolean;
  showLibidoLevel?: boolean;
  // Bio approval system
  pendingBio?: string;
  bioApprovalStatus?: BioApprovalStatus;

  static fromProfile(profile: Profile): ProfileResponseDto {
    return {
      ...profile,
      profilePictureUrl: profile.profilePictureUrl ?? undefined,
      coverPictureUrl: profile.coverPictureUrl ?? undefined,
      bio: profile.bio ?? undefined,
      location: profile.location ?? undefined,
      showLocation: profile.showLocation,
      showAge: profile.showAge,
      searchable: profile.searchable,
      showOnlineStatus: profile.showOnlineStatus,
      allowMessagesFrom: profile.allowMessagesFrom,
      lastActiveAt: profile.lastActiveAt ?? undefined,
      profileViews: profile.profileViews,
      // New fields
      genderIdentity: profile.genderIdentity ?? undefined,
      sexualOrientation: profile.sexualOrientation ?? undefined,
      relationshipStatus: profile.relationshipStatus ?? undefined,
      lookingFor: profile.lookingFor,
      libidoLevel: profile.libidoLevel ?? undefined,
      // Privacy settings for new fields
      showGenderIdentity: profile.showGenderIdentity,
      showSexualOrientation: profile.showSexualOrientation,
      showRelationshipStatus: profile.showRelationshipStatus,
      showLookingFor: profile.showLookingFor,
      showLibidoLevel: profile.showLibidoLevel,
      // Bio approval system
      pendingBio: profile.pendingBio ?? undefined,
      bioApprovalStatus: profile.bioApprovalStatus,
    };
  }
}
