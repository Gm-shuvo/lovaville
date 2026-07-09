import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { UserStatus } from '../../enums/user-status.enum';

// ============================================================================
// User Status Management DTOs
// ============================================================================

export class UpdateUserStatusDto {
  @IsEnum(UserStatus)
  @IsNotEmpty()
  status!: UserStatus;

  @IsOptional()
  @IsString()
  adminNotes?: string;

  @IsOptional()
  @IsString()
  rejectionReason?: string;

  @IsOptional()
  @IsString()
  suspensionReason?: string;

  @IsOptional()
  @IsDateString()
  suspensionUntil?: string; // ISO date string for temporary suspensions
}

// ============================================================================
// User Listing and Filtering DTOs
// ============================================================================

export class AdminUserListDto {
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  @IsNumber()
  @Min(0)
  offset?: number;

  @IsOptional()
  @IsBoolean()
  emailVerified?: boolean;

  @IsOptional()
  @IsBoolean()
  hasProfile?: boolean;

  @IsOptional()
  @IsDateString()
  registeredAfter?: string;

  @IsOptional()
  @IsDateString()
  registeredBefore?: string;

  @IsOptional()
  @IsString()
  sortBy?: 'createdAt' | 'updatedAt' | 'nickname' | 'fullName' | 'email';

  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}

// ============================================================================
// User Response DTOs
// ============================================================================

export class AdminUserResponseDto {
  id!: string;
  email!: string;
  fullName!: string;
  nickname!: string;
  status!: UserStatus;
  isActive!: boolean;
  isBlocked!: boolean;
  emailVerified!: boolean;
  phoneNumberVerified!: boolean;
  identityVerified!: boolean;
  identityVerifiedAt?: Date;
  identityVerificationMethod?: string;
  dateOfBirth!: Date;
  gender!: string;
  pronouns?: string;
  phoneNumber?: string;
  slug!: string;
  createdAt!: Date;
  updatedAt!: Date;
  adminNotes?: string;
  rejectionReason?: string;
  suspensionReason?: string;
  suspensionUntil?: Date;
  hasProfile!: boolean;
  profileCompleteness!: number; // 0-100 percentage
  lastActiveAt?: Date;
  profileViews!: number;
  // Social stats
  friendsCount!: number;
  followersCount!: number;
  followingCount!: number;
  // Activity metrics
  postsCount!: number;
  commentsCount!: number;
  reactionsCount!: number;
  // Moderation history
  moderationFlags!: number;
  contentViolations!: number;
  // Profile data
  profile?: {
    id: string;
    profilePictureUrl?: string;
    coverPictureUrl?: string;
    bio?: string;
    location?: string;
    allowMessagesFrom: string[];
    showOnlineStatus: boolean;
    showAge: boolean;
    showLocation: boolean;
    searchable: boolean;
    // Identity fields
    genderIdentity?: string;
    sexualOrientation?: string;
    relationshipStatus?: string;
    lookingFor?: string[];
    libidoLevel?: string;
    // Privacy settings for identity fields
    showGenderIdentity: boolean;
    showSexualOrientation: boolean;
    showRelationshipStatus: boolean;
    showLookingFor: boolean;
    showLibidoLevel: boolean;
  };
}

// ============================================================================
// User Statistics DTOs
// ============================================================================

export class UserStatisticsDto {
  totalUsers!: number;
  activeUsers!: number;
  pendingUsers!: number;
  blockedUsers!: number;
  suspendedUsers!: number;
  deletedUsers!: number;
  verifiedUsers!: number;
  usersWithProfiles!: number;
  newUsersToday!: number;
  newUsersThisWeek!: number;
  newUsersThisMonth!: number;
  averageProfileCompleteness!: number;
}

export class UserGrowthStatsDto {
  date!: string; // YYYY-MM-DD format
  newRegistrations!: number;
  activations!: number;
  deletions!: number;
  netGrowth!: number;
}

export class UserDemographicsDto {
  ageGroups!: {
    '18-24': number;
    '25-34': number;
    '35-44': number;
    '45-54': number;
    '55-64': number;
    '65+': number;
    unknown: number;
  };
  genderDistribution!: {
    [key: string]: number;
  };
  topLocations!: {
    location: string;
    count: number;
  }[];
}

// ============================================================================
// Bulk Operations DTOs
// ============================================================================

export class BulkUserActionDto {
  @IsArray()
  @IsUUID(4, { each: true })
  userIds!: string[];

  @IsEnum(['block', 'unblock', 'suspend', 'activate', 'delete', 'verify_email'])
  action!:
    | 'block'
    | 'unblock'
    | 'suspend'
    | 'activate'
    | 'delete'
    | 'verify_email';

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsDateString()
  suspensionUntil?: string;
}

export class BulkActionResultDto {
  totalRequested!: number;
  successful!: number;
  failed!: number;
  errors!: {
    userId: string;
    error: string;
  }[];
  processedAt!: Date;
}

// ============================================================================
// User Activity DTOs
// ============================================================================

export class UserActivityLogDto {
  id!: string;
  userId!: string;
  action!: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  timestamp!: Date;
}

export class AdminActionLogDto {
  id!: string;
  adminId!: string;
  adminEmail!: string;
  targetUserId?: string;
  targetUserEmail?: string;
  action!: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  timestamp!: Date;
}

// ============================================================================
// User Detail DTOs
// ============================================================================

export class UserDetailRequestDto {
  @IsUUID()
  userId!: string;
}

export class UserDetailResponseDto extends AdminUserResponseDto {
  // Extended with detailed information
  sessions!: AdminSessionResponseDto[];
  recentActivity!: UserActivityLogDto[];
  moderationHistory!: {
    id: string;
    contentType: string;
    decision: string;
    reasons: string[];
    moderatedAt: Date;
    reviewRequired: boolean;
  }[];
  socialConnections!: {
    friendsCount: number;
    followersCount: number;
    followingCount: number;
    mutualConnections: number;
  };
  contentStats!: {
    postsCount: number;
    commentsCount: number;
    reactionsGiven: number;
    reactionsReceived: number;
    sharesCount: number;
  };
}

// ============================================================================
// Search and Filter DTOs
// ============================================================================

export class AdvancedUserSearchDto {
  @IsOptional()
  @IsString()
  query?: string;

  @IsOptional()
  @IsArray()
  @IsEnum(UserStatus, { each: true })
  statuses?: UserStatus[];

  @IsOptional()
  @IsNumber()
  @Min(18)
  @Max(100)
  minAge?: number;

  @IsOptional()
  @IsNumber()
  @Min(18)
  @Max(100)
  maxAge?: number;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsBoolean()
  emailVerified?: boolean;

  @IsOptional()
  @IsBoolean()
  hasViolations?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  minProfileCompleteness?: number;

  @IsOptional()
  @IsDateString()
  lastActiveAfter?: string;

  @IsOptional()
  @IsDateString()
  lastActiveBefore?: string;

  @IsOptional()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  @IsNumber()
  @Min(0)
  offset?: number;
}

// ============================================================================
// Session Management DTOs
// ============================================================================

export class UserSessionsDto {
  @IsUUID()
  userId!: string;
}

export class ForceLogoutDto {
  @IsUUID()
  userId!: string;

  @IsOptional()
  @IsString()
  sessionId?: string; // If not provided, logs out all sessions

  @IsOptional()
  @IsString()
  reason?: string;
}

export class AdminSessionResponseDto {
  id!: string;
  userId!: string;
  deviceId!: string;
  ipAddress!: string;
  userAgent!: string;
  location?: string;
  isActive!: boolean;
  lastActivity!: Date;
  expiresAt!: Date;
  createdAt!: Date;
}
