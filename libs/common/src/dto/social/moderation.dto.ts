import { IsEnum, IsUUID } from 'class-validator';

export enum ModerationStatusDto {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum ModerationDecisionDto {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  FLAGGED = 'FLAGGED',
}

export enum ModerationReasonDto {
  HATE_SPEECH = 'HATE_SPEECH',
  HARASSMENT = 'HARASSMENT',
  VIOLENCE = 'VIOLENCE',
  SELF_HARM = 'SELF_HARM',
  SEXUAL_CONTENT = 'SEXUAL_CONTENT',
  SPAM = 'SPAM',
  MISINFORMATION = 'MISINFORMATION',
  IMPERSONATION = 'IMPERSONATION',
  PRIVACY_VIOLATION = 'PRIVACY_VIOLATION',
  COPYRIGHT = 'COPYRIGHT',
  INAPPROPRIATE_LANGUAGE = 'INAPPROPRIATE_LANGUAGE',
  OFF_TOPIC = 'OFF_TOPIC',
  OTHER = 'OTHER',
}

export class GetModerationDetailsDto {
  @IsUUID()
  contentId!: string;

  @IsEnum(['post', 'comment'])
  contentType!: 'post' | 'comment';
}

export class ModerationDetailsResponseDto {
  id!: string;
  contentId!: string;
  contentType!: 'post' | 'comment';
  authorId!: string;
  content!: string;
  status!: ModerationStatusDto;
  decision!: ModerationDecisionDto;
  confidence?: number;
  reasons!: ModerationReasonDto[];
  explanation?: string;
  flaggedCategories!: string[];
  suggestedAction?: string;
  reviewRequired!: boolean;
  aiProvider?: string;
  aiModel?: string;
  moderatedBy?: string;
  moderatedAt?: Date;
  processingTime?: number;
  createdAt!: Date;
  updatedAt!: Date;
}
