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
import {
  BioApprovalStatus,
  GenderIdentity,
  LibidoLevel,
  LookingFor,
  MessagePermission,
  Profile,
  RelationshipStatus,
  SexualOrientation,
} from '../../generated/prisma';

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

  // Bio approval system (internal use only)
  @IsString()
  @IsOptional()
  pendingBio?: string;

  @IsEnum(BioApprovalStatus)
  @IsOptional()
  bioApprovalStatus?: BioApprovalStatus;
}

export class ProfileResponseDto {
  id: string;
  userId: string;
  profilePictureUrl?: string;
  coverPictureUrl?: string;
  bio?: string;
  location?: string;
  showLocation: boolean;
  showAge: boolean;
  searchable: boolean;
  showOnlineStatus: boolean;
  allowMessagesFrom: MessagePermission[];
  lastActiveAt?: Date;
  createdAt: Date;
  updatedAt: Date;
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
