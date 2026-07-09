import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export enum FileType {
  IMAGE = 'image',
  VIDEO = 'video',
  DOCUMENT = 'document',
  AUDIO = 'audio',
}

export enum UploadPurpose {
  PROFILE_PICTURE = 'profile_picture',
  COVER_PICTURE = 'cover_picture',
  POST_MEDIA = 'post_media',
  MESSAGE_MEDIA = 'message_media',
  DOCUMENT = 'document',
  ADMIN_VIDEO = 'admin_video',
  ADMIN_VIDEO_THUMBNAIL = 'admin_video_thumbnail',
}

export class GetSignedUrlDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  fileName!: string;

  @IsEnum(FileType)
  fileType!: FileType;

  @IsEnum(UploadPurpose)
  purpose!: UploadPurpose;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  contentType!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  userId?: string; // For user-specific uploads
}

export class ValidateFileDto {
  @IsString()
  @IsNotEmpty()
  fileKey!: string;

  @IsOptional()
  @IsString()
  userId?: string;
}

export class DeleteFileDto {
  @IsString()
  @IsNotEmpty()
  fileKey!: string;

  @IsOptional()
  @IsString()
  userId?: string;
}
