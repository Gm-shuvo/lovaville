import { IsEnum, IsUUID } from 'class-validator';

export enum ReactionTargetDto {
  POST = 'POST',
  COMMENT = 'COMMENT',
}

export enum ReactionTypeDto {
  LIKE = 'LIKE',
  LOVE = 'LOVE',
  HAHA = 'HAHA',
  WOW = 'WOW',
  SAD = 'SAD',
  ANGRY = 'ANGRY',
}

export class AddPostReactionDto {
  @IsUUID()
  postId!: string;

  @IsEnum(ReactionTypeDto)
  reactionType!: ReactionTypeDto;
}

export class RemovePostReactionDto {
  @IsUUID()
  postId!: string;
}

export class AddCommentReactionDto {
  @IsUUID()
  commentId!: string;

  @IsEnum(ReactionTypeDto)
  reactionType!: ReactionTypeDto;
}

export class RemoveCommentReactionDto {
  @IsUUID()
  commentId!: string;
}
