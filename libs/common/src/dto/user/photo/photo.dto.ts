import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Min,
} from 'class-validator';

export enum PhotoAlbumType {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
}

export class CreatePhotoDto {
  @IsString()
  @IsNotEmpty()
  @IsUrl()
  url!: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  order?: number;

  @IsEnum(PhotoAlbumType)
  @IsOptional()
  albumType?: PhotoAlbumType;
}

export class UpdatePhotoOrderDto {
  @IsString()
  @IsNotEmpty()
  photoId!: string;

  @IsNumber()
  @Min(0)
  order!: number;
}

export class PhotoResponseDto {
  id!: string;
  userId!: string;
  url!: string;
  order!: number;
  albumType!: PhotoAlbumType;
  createdAt!: Date;
  updatedAt!: Date;
}

export class UserPhotosResponseDto {
  photos!: PhotoResponseDto[];
  total!: number;
}

export enum PrivateAlbumAccessStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum AccessDuration {
  HOURS_24 = 'HOURS_24',
  HOURS_48 = 'HOURS_48',
  WEEK_1 = 'WEEK_1',
  MONTH_1 = 'MONTH_1',
  PERMANENT = 'PERMANENT',
}

export class RequestPrivateAlbumAccessDto {
  @IsString()
  @IsNotEmpty()
  ownerId!: string;

  @IsString()
  @IsOptional()
  message?: string;
}

export class RespondToAccessRequestDto {
  @IsString()
  @IsNotEmpty()
  requestId!: string;

  @IsBoolean()
  @IsNotEmpty()
  approved!: boolean;

  @IsEnum(AccessDuration)
  @IsOptional()
  duration?: AccessDuration;
}

export class PrivateAlbumAccessRequestResponseDto {
  id!: string;
  requesterId!: string;
  ownerId!: string;
  status!: PrivateAlbumAccessStatus;
  message?: string;
  createdAt!: Date;
  respondedAt?: Date;
  requester?: {
    id: string;
    nickname: string;
    slug: string;
    profilePictureUrl?: string;
  };
}

export class PrivateAlbumAccessResponseDto {
  id!: string;
  grantedTo!: string;
  ownerId!: string;
  grantedAt!: Date;
  duration!: AccessDuration;
  expiresAt?: Date;
  user?: {
    id: string;
    nickname: string;
    slug: string;
    profilePictureUrl?: string;
  };
}

export class CheckAlbumAccessResponseDto {
  canViewPublic!: boolean;
  canViewPrivate!: boolean;
  hasAccess!: boolean;
  reason?: string;
  duration?: AccessDuration;
  expiresAt?: Date;
}
