import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { UserResponseDto } from '../user/user-response.dto';
import { ModerationDecisionDto, ModerationStatusDto } from './moderation.dto';
import { ReactionTypeDto } from './reaction.dto';

export enum PostVisibilityDto {
  PUBLIC = 'PUBLIC',
  FOLLOWERS = 'FOLLOWERS',
  FRIENDS = 'FRIENDS',
  PRIVATE = 'PRIVATE',
}

export enum ShareTypeDto {
  RESHARE = 'RESHARE',
  QUOTE = 'QUOTE',
}

export enum MediaTypeDto {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  AUDIO = 'AUDIO',
  DOCUMENT = 'DOCUMENT',
}

export enum TagStatusDto {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export class PostMediaItemDto {
  @IsString()
  @IsNotEmpty()
  fileKey!: string;

  @IsString()
  @IsNotEmpty()
  url!: string;

  @IsEnum(MediaTypeDto)
  type!: MediaTypeDto;

  @IsOptional()
  @Min(0)
  order?: number;
}

// DTO for frontend to send to API Gateway (without authorId)
export class CreatePostRequestDto {
  @IsString()
  @MaxLength(8000)
  @IsOptional()
  content?: string;

  @IsEnum(PostVisibilityDto)
  visibility!: PostVisibilityDto;

  @IsBoolean()
  @IsOptional()
  allowComments?: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PostMediaItemDto)
  @ArrayMaxSize(10)
  @IsOptional()
  media?: PostMediaItemDto[];

  // Explicit tags (people tagged in the post)
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(20)
  @IsOptional()
  taggedUserIds?: string[];

  // Mentions extracted from content (optional server-side validation)
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(50)
  @IsOptional()
  mentionedUserIds?: string[];

  // Hashtags extracted from content (without '#')
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(50)
  @IsOptional()
  hashtags?: string[];
}

// DTO for internal service communication (with authorId)
export class CreatePostDto {
  @IsUUID()
  authorId!: string;

  @IsString()
  @MaxLength(8000)
  @IsOptional()
  content?: string;

  @IsEnum(PostVisibilityDto)
  visibility!: PostVisibilityDto;

  @IsBoolean()
  @IsOptional()
  allowComments?: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PostMediaItemDto)
  @ArrayMaxSize(10)
  @IsOptional()
  media?: PostMediaItemDto[];

  // Explicit tags (people tagged in the post)
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(20)
  @IsOptional()
  taggedUserIds?: string[];

  // Mentions extracted from content (optional server-side validation)
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(50)
  @IsOptional()
  mentionedUserIds?: string[];

  // Hashtags extracted from content (without '#')
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(50)
  @IsOptional()
  hashtags?: string[];
}

export class SharePostDto {
  @IsUUID()
  originalPostId!: string;
}

export class QuotePostDto {
  @IsUUID()
  originalPostId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(8000)
  content!: string;
}

export class GetPostByIdDto {
  @IsUUID()
  id!: string;
}

export class GetUserPostsDto {
  @IsUUID()
  userId!: string;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @Min(1)
  limit?: number;
}

export class GetFeedDto {
  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @Min(1)
  limit?: number;

  @IsOptional()
  @IsString()
  @IsIn(['FOR_YOU', 'FOLLOWING'])
  feedType?: 'FOR_YOU' | 'FOLLOWING';
}

export class PostResponseDto {
  id!: string;
  authorId!: string; // Keep authorId for backward compatibility and internal logic
  author!: UserResponseDto; // Full author information
  content?: string;
  visibility!: PostVisibilityDto;
  allowComments!: boolean;
  isEdited!: boolean;
  deletedAt?: Date;
  originalPostId?: string;
  originalPost?: PostResponseDto; // For shared/quoted posts
  shareType?: ShareTypeDto;
  commentsCount!: number;
  reactionsCount!: number;
  resharesCount!: number;
  quotesCount!: number;
  media!: Array<{
    id: string;
    fileKey: string;
    url: string;
    type: MediaTypeDto;
    order: number;
  }>;
  tags?: Array<{
    id: string;
    userId: string;
    status: TagStatusDto;
    respondedAt?: Date;
  }>;
  createdAt!: Date;
  updatedAt!: Date;

  // Moderation fields
  moderationStatus?: ModerationStatusDto;
  moderationDecision?: ModerationDecisionDto;
  moderationExplanation?: string;

  // Convenience flags
  myReaction?: ReactionTypeDto;

  // Reaction breakdown (optional - only included when specifically requested)
  reactionBreakdown?: Record<ReactionTypeDto, number>;
}

export class PostListResponseDto {
  posts!: PostResponseDto[];
  hasMore!: boolean;
  nextCursor?: string;
}

export class PostReactionUserDto {
  id!: string;
  nickname!: string;
  profilePictureUrl?: string;
  reactionType!: ReactionTypeDto;
  createdAt!: Date;
}

export class PostReactionsResponseDto {
  postId!: string;
  totalCount!: number;
  reactionCounts!: Record<ReactionTypeDto, number>;
  reactions!: PostReactionUserDto[];
}

// ============================================================
// Hashtag DTOs
// ============================================================

export class TrendingHashtagDto {
  tag!: string;
  count!: number;
  trend?: 'up' | 'down' | 'stable';
}

export class TrendingHashtagsResponseDto {
  hashtags!: TrendingHashtagDto[];
}

export class GetPostsByHashtagDto {
  @IsString()
  @IsNotEmpty()
  hashtag!: string;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

// ============================================================
// Tag Approval DTOs
// ============================================================

export class ApproveTagDto {
  @IsUUID()
  @IsNotEmpty()
  postId!: string;

  @IsUUID()
  @IsNotEmpty()
  tagId!: string;
}

export class RejectTagDto {
  @IsUUID()
  @IsNotEmpty()
  postId!: string;

  @IsUUID()
  @IsNotEmpty()
  tagId!: string;
}

export class TagApprovalResponseDto {
  success!: boolean;
  message!: string;
  tag?: {
    id: string;
    postId: string;
    taggedUserId: string;
    status: TagStatusDto;
    respondedAt: Date;
  };
}
