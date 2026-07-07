import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

// JSON-compatible type for Prisma (excluding null to match InputJsonValue)
export type JsonValue =
  | string
  | number
  | boolean
  | { [key: string]: JsonValue }
  | JsonValue[];

export enum NotificationType {
  FRIEND_REQUEST_RECEIVED = 'FRIEND_REQUEST_RECEIVED',
  FRIEND_REQUEST_ACCEPTED = 'FRIEND_REQUEST_ACCEPTED',
  FRIEND_REQUEST_DECLINED = 'FRIEND_REQUEST_DECLINED',
  NEW_FOLLOWER = 'NEW_FOLLOWER',
  PROFILE_VIEWED = 'PROFILE_VIEWED',
  WINK_RECEIVED = 'WINK_RECEIVED',
  SYSTEM_ANNOUNCEMENT = 'SYSTEM_ANNOUNCEMENT',
  SECURITY_ALERT = 'SECURITY_ALERT',
  // Social content
  POST_LIKED = 'POST_LIKED',
  POST_COMMENTED = 'POST_COMMENTED',
  POST_SHARED = 'POST_SHARED',
  POST_QUOTED = 'POST_QUOTED',
  COMMENT_LIKED = 'COMMENT_LIKED',
  USER_TAGGED = 'USER_TAGGED',
  USER_MENTIONED = 'USER_MENTIONED',
  // Post moderation
  POST_APPROVED = 'POST_APPROVED',
  POST_REJECTED = 'POST_REJECTED',
  POST_VISIBLE = 'POST_VISIBLE',
  // Bio approval
  BIO_PENDING_APPROVAL = 'BIO_PENDING_APPROVAL',
  BIO_APPROVED = 'BIO_APPROVED',
  BIO_REJECTED = 'BIO_REJECTED',
  // Profile report
  PROFILE_REPORT_APPROVED = 'PROFILE_REPORT_APPROVED',
  PROFILE_REPORT_REJECTED = 'PROFILE_REPORT_REJECTED',
  // Private album access
  PRIVATE_ALBUM_ACCESS_REQUESTED = 'PRIVATE_ALBUM_ACCESS_REQUESTED',
  PRIVATE_ALBUM_ACCESS_GRANTED = 'PRIVATE_ALBUM_ACCESS_GRANTED',
  PRIVATE_ALBUM_ACCESS_REJECTED = 'PRIVATE_ALBUM_ACCESS_REJECTED',
  PRIVATE_ALBUM_ACCESS_REVOKED = 'PRIVATE_ALBUM_ACCESS_REVOKED',
  // Admin support conversations
  ADMIN_CONVERSATION_NEW_MESSAGE = 'ADMIN_CONVERSATION_NEW_MESSAGE',
  ADMIN_CONVERSATION_STATUS_CHANGED = 'ADMIN_CONVERSATION_STATUS_CHANGED',
  ADMIN_CONVERSATION_CREATED = 'ADMIN_CONVERSATION_CREATED',
  // Stripe Identity verification
  IDENTITY_VERIFIED = 'IDENTITY_VERIFIED',
  IDENTITY_REJECTED = 'IDENTITY_REJECTED',
  IDENTITY_REQUIRES_INPUT = 'IDENTITY_REQUIRES_INPUT',
  IDENTITY_CANCELED = 'IDENTITY_CANCELED',
}

export class CreateNotificationDto {
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @IsEnum(NotificationType)
  @IsNotEmpty()
  type!: NotificationType;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  title!: string;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  message!: string;

  @IsOptional()
  @IsObject()
  data?: JsonValue;

  @IsOptional()
  @IsUUID()
  sourceUserId?: string;

  @IsOptional()
  @IsString()
  sourceType?: string;

  @IsOptional()
  @IsString()
  sourceId?: string;
}

// Client-side DTO for API Gateway (userId is set from JWT token)
export class CreateNotificationClientDto {
  @IsEnum(NotificationType)
  @IsNotEmpty()
  type!: NotificationType;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  title!: string;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  message!: string;

  @IsOptional()
  @IsObject()
  data?: JsonValue;

  @IsOptional()
  @IsUUID()
  sourceUserId?: string;

  @IsOptional()
  @IsString()
  sourceType?: string;

  @IsOptional()
  @IsString()
  sourceId?: string;
}

// Admin/Testing DTO that allows specifying target userId
export class CreateNotificationAdminDto {
  @IsUUID()
  @IsNotEmpty()
  targetUserId!: string;

  @IsEnum(NotificationType)
  @IsNotEmpty()
  type!: NotificationType;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  title!: string;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  message!: string;

  @IsOptional()
  @IsObject()
  data?: JsonValue;

  @IsOptional()
  @IsUUID()
  sourceUserId?: string;

  @IsOptional()
  @IsString()
  sourceType?: string;

  @IsOptional()
  @IsString()
  sourceId?: string;
}
