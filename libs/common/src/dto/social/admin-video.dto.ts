import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export enum AdminVideoStatusDto {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
}

export class CreateAdminVideoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsString()
  @IsNotEmpty()
  videoUrl!: string;

  @IsString()
  @IsNotEmpty()
  videoFileKey!: string;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @IsOptional()
  @IsString()
  thumbnailFileKey?: string;

  @IsEnum(AdminVideoStatusDto)
  status!: AdminVideoStatusDto;

  @IsOptional()
  publishedAt?: Date;

  @IsString()
  @IsNotEmpty()
  mimeType!: string;

  @IsInt()
  @Min(1)
  @Max(60)
  videoDurationSec!: number;

  @IsInt()
  @Min(1)
  videoWidth!: number;

  @IsInt()
  @Min(1)
  videoHeight!: number;

  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.55)
  @Max(0.57)
  videoAspectRatio!: number;

  @IsInt()
  @Min(1)
  @Max(100 * 1024 * 1024)
  videoSizeBytes!: number;
}

export class UpdateAdminVideoDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @IsOptional()
  @IsString()
  thumbnailFileKey?: string;

  @IsOptional()
  @IsEnum(AdminVideoStatusDto)
  status?: AdminVideoStatusDto;

  @IsOptional()
  publishedAt?: Date;
}

export class PublishAdminVideoDto {
  @IsOptional()
  publishedAt?: Date;
}

export class GetAdminVideosDto {
  @IsOptional()
  @IsEnum(AdminVideoStatusDto)
  status?: AdminVideoStatusDto;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class AdminVideoResponseDto {
  @IsUUID()
  id!: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  videoUrl!: string;

  @IsString()
  videoFileKey!: string;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @IsOptional()
  @IsString()
  thumbnailFileKey?: string;

  @IsEnum(AdminVideoStatusDto)
  status!: AdminVideoStatusDto;

  @IsOptional()
  publishedAt?: Date;

  @IsString()
  createdBy!: string;

  createdAt!: Date;
  updatedAt!: Date;

  @IsString()
  mimeType!: string;
  @IsInt()
  videoDurationSec!: number;
  @IsInt()
  videoWidth!: number;
  @IsInt()
  videoHeight!: number;
  @IsNumber()
  videoAspectRatio!: number;
  @IsInt()
  videoSizeBytes!: number;
}

export class AdminVideoListResponseDto {
  data!: AdminVideoResponseDto[];
  hasMore!: boolean;
  nextCursor?: string;
}
