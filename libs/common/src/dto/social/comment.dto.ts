import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateCommentDto {
  @IsUUID()
  postId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  content!: string;

  @IsOptional()
  @IsUUID()
  parentCommentId?: string;

  // Mentions extracted from content (optional server-side validation)
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(50)
  @IsOptional()
  mentionedUserIds?: string[];
}

export class DeleteCommentDto {
  @IsUUID()
  commentId!: string;
}

export class GetCommentsDto {
  @IsUUID()
  postId!: string;

  @IsOptional()
  @IsUUID()
  parentCommentId?: string;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @Min(1)
  limit?: number;
}

export class CommentResponseDto {
  id!: string;
  postId!: string;
  authorId!: string;
  content?: string;
  parentCommentId?: string;
  depth!: number;
  isEdited!: boolean;
  deletedAt?: Date;
  reactionsCount!: number;
  repliesCount!: number;
  createdAt!: Date;
  updatedAt!: Date;

  myReaction?: string;
}

export class CommentListResponseDto {
  comments!: CommentResponseDto[];
  hasMore!: boolean;
  nextCursor?: string;
}
