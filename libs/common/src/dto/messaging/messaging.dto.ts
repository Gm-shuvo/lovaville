import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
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

// ============================================================
// Enums
// ============================================================

export enum MessageTypeDto {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  AUDIO = 'AUDIO',
  DOCUMENT = 'DOCUMENT',
  SYSTEM = 'SYSTEM',
}

export enum ConversationTypeDto {
  DIRECT = 'DIRECT',
  GROUP = 'GROUP',
}

export enum GroupMemberRoleDto {
  ADMIN = 'ADMIN',
  MODERATOR = 'MODERATOR',
  MEMBER = 'MEMBER',
}

export enum GroupPrivacyDto {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
  SECRET = 'SECRET',
}

export enum MessageStatusDto {
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  READ = 'READ',
  FAILED = 'FAILED',
}

// ============================================================
// Media DTOs
// ============================================================

export class MessageMediaDto {
  @IsString()
  @IsNotEmpty()
  fileKey!: string;

  @IsString()
  @IsNotEmpty()
  url!: string;

  @IsString()
  @IsNotEmpty()
  filename!: string;

  @IsString()
  @IsNotEmpty()
  mimeType!: string;

  @IsInt()
  @Min(0)
  fileSize!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  width?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  height?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  duration?: number;

  @IsOptional()
  @IsString()
  thumbnail?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;
}

// ============================================================
// Message DTOs
// ============================================================

export class SendMessageDto {
  @IsUUID()
  conversationId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  content?: string;

  @IsOptional()
  @IsEnum(MessageTypeDto)
  type?: MessageTypeDto;

  @IsOptional()
  @IsUUID()
  replyToId?: string;

  @IsOptional()
  @IsUUID()
  forwardedFromId?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MessageMediaDto)
  @ArrayMaxSize(10)
  media?: MessageMediaDto[];
}

export class EditMessageDto {
  @IsUUID()
  messageId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  content!: string;
}

export class DeleteMessageDto {
  @IsUUID()
  messageId!: string;
}

export class ReactToMessageDto {
  @IsUUID()
  messageId!: string;

  @IsString()
  @IsNotEmpty()
  reactionType!: string; // Using ReactionType from existing system
}

export class MarkMessagesReadDto {
  @IsUUID()
  conversationId!: string;

  @IsOptional()
  @IsUUID()
  lastMessageId?: string; // Mark all messages up to this one as read
}

// ============================================================
// Conversation DTOs
// ============================================================

export class CreateDirectConversationDto {
  @IsUUID()
  recipientId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  initialMessage?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MessageMediaDto)
  @ArrayMaxSize(10)
  initialMedia?: MessageMediaDto[];
}

export class CreateGroupConversationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsEnum(GroupPrivacyDto)
  privacy!: GroupPrivacyDto;

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(1000)
  maxMembers?: number;

  @IsOptional()
  @IsBoolean()
  allowInvites?: boolean;

  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(100)
  initialMemberIds!: string[];
}

export class UpdateGroupConversationDto {
  @IsUUID()
  conversationId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsEnum(GroupPrivacyDto)
  privacy?: GroupPrivacyDto;

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(1000)
  maxMembers?: number;

  @IsOptional()
  @IsBoolean()
  allowInvites?: boolean;
}

export class AddGroupMembersDto {
  @IsUUID()
  conversationId!: string;

  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(50)
  userIds!: string[];
}

export class RemoveGroupMemberDto {
  @IsUUID()
  conversationId!: string;

  @IsUUID()
  userId!: string;
}

export class UpdateMemberRoleDto {
  @IsUUID()
  conversationId!: string;

  @IsUUID()
  userId!: string;

  @IsEnum(GroupMemberRoleDto)
  role!: GroupMemberRoleDto;
}

export class LeaveConversationDto {
  @IsUUID()
  conversationId!: string;
}

// ============================================================
// Query DTOs
// ============================================================

export class GetConversationsDto {
  @IsOptional()
  @IsEnum(ConversationTypeDto)
  type?: ConversationTypeDto;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value ? parseInt(value as string, 10) : undefined,
  )
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @IsOptional()
  @Transform(
    ({ value }: { value: unknown }) => value === 'true' || value === true,
  )
  @IsBoolean()
  includeArchived?: boolean;
}

export class GetMessagesDto {
  @IsUUID()
  conversationId!: string;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value ? parseInt(value as string, 10) : undefined,
  )
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsEnum(MessageTypeDto)
  messageType?: MessageTypeDto;
}

export class SearchMessagesDto {
  @IsUUID()
  conversationId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  query!: string;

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
// Settings DTOs
// ============================================================

export class UpdateConversationSettingsDto {
  @IsUUID()
  conversationId!: string;

  @IsOptional()
  @IsBoolean()
  isMuted?: boolean;

  @IsOptional()
  @IsString()
  muteUntil?: string; // ISO date string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  customName?: string;

  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;

  @IsOptional()
  @IsBoolean()
  isArchived?: boolean;

  @IsOptional()
  @IsBoolean()
  isBlocked?: boolean;
}

export class SetTypingIndicatorDto {
  @IsUUID()
  conversationId!: string;

  @IsBoolean()
  isTyping!: boolean;
}

// ============================================================
// Response DTOs
// ============================================================

export class ConversationParticipantDto {
  id!: string;
  userId!: string;
  slug?: string;
  role?: GroupMemberRoleDto;
  isActive!: boolean;
  canSendMessages!: boolean;
  notifications!: boolean;
  lastReadAt?: Date;
  lastReadMessageId?: string;
  joinedAt!: Date;
  leftAt?: Date;
  invitedBy?: string;
}

export class MessageDto {
  id!: string;
  conversationId!: string;
  senderId!: string;
  senderName?: string;
  senderAvatar?: string;
  content?: string;
  type!: MessageTypeDto;
  isEdited!: boolean;
  editedAt?: Date;
  deletedAt?: Date;
  isSystemMessage!: boolean;
  replyToId?: string;
  replyTo?: MessageDto;
  forwardedFromId?: string;
  forwardedFrom?: MessageDto;
  createdAt!: Date;
  updatedAt!: Date;
  media!: MessageMediaDto[];
  reactions?: Array<{
    userId: string;
    reactionType: string;
    createdAt: Date;
  }>;
  deliveryStatus?: Array<{
    userId: string;
    status: MessageStatusDto;
    readAt?: Date;
  }>;
}

export class ConversationDto {
  id!: string;
  type!: ConversationTypeDto;
  name?: string;
  description?: string;
  imageUrl?: string;
  privacy?: GroupPrivacyDto;
  maxMembers?: number;
  allowInvites!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
  lastMessageAt?: Date;
  participants!: ConversationParticipantDto[];
  lastMessage?: MessageDto;
  unreadCount?: number;

  // User-specific settings
  settings?: {
    isMuted: boolean;
    muteUntil?: Date;
    customName?: string;
    isPinned: boolean;
    isArchived: boolean;
    isBlocked: boolean;
  };
}

export class ConversationListDto {
  conversations!: ConversationDto[];
  hasMore!: boolean;
  nextCursor?: string;
}

export class MessageListDto {
  messages!: MessageDto[];
  hasMore!: boolean;
  nextCursor?: string;
}

export class TypingIndicatorDto {
  conversationId!: string;
  userId!: string;
  isTyping!: boolean;
  updatedAt!: Date;
}

// ============================================================
// Real-time Event DTOs
// ============================================================

export class MessageSentEventDto {
  message!: MessageDto;
  conversationId!: string;
  senderId!: string;
}

export class MessageEditedEventDto {
  messageId!: string;
  conversationId!: string;
  content!: string;
  editedAt!: Date;
}

export class MessageDeletedEventDto {
  messageId!: string;
  conversationId!: string;
  deletedAt!: Date;
}

export class MessageReactionEventDto {
  messageId!: string;
  conversationId!: string;
  userId!: string;
  reactionType!: string;
  action!: 'added' | 'removed';
}

export class ConversationUpdatedEventDto {
  conversation!: ConversationDto;
  updatedFields!: string[];
}

export class ParticipantJoinedEventDto {
  conversationId!: string;
  participant!: ConversationParticipantDto;
  invitedBy?: string;
}

export class ParticipantLeftEventDto {
  conversationId!: string;
  userId!: string;
  leftAt!: Date;
}

export class TypingEventDto {
  conversationId!: string;
  userId!: string;
  isTyping!: boolean;
}

// ============================================================
// Admin Conversation DTOs
// ============================================================

export enum AdminConversationCategoryDto {
  SUPPORT = 'SUPPORT',
  BUG_REPORT = 'BUG_REPORT',
  SUGGESTION = 'SUGGESTION',
  BILLING = 'BILLING',
  ACCOUNT = 'ACCOUNT',
  CONTENT = 'CONTENT',
  OTHER = 'OTHER',
}

export enum AdminConversationStatusDto {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  WAITING_USER = 'WAITING_USER',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export enum AdminConversationPriorityDto {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export class CreateAdminConversationDto {
  @IsEnum(AdminConversationCategoryDto)
  category!: AdminConversationCategoryDto;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  initialMessage!: string;
}

export class AdminConversationDto {
  id!: string;
  conversationId!: string;
  adminId!: string | null;
  userId!: string;
  userName?: string;
  userEmail?: string;
  userAvatar?: string;
  category!: AdminConversationCategoryDto;
  status!: AdminConversationStatusDto;
  priority!: AdminConversationPriorityDto;
  createdAt!: Date;
  updatedAt!: Date;
  resolvedAt!: Date | null;
  conversation?: ConversationDto;
}

export class UpdateAdminConversationDto {
  @IsOptional()
  @IsString()
  @IsUUID()
  adminId?: string;

  @IsOptional()
  @IsEnum(AdminConversationStatusDto)
  status?: AdminConversationStatusDto;

  @IsOptional()
  @IsEnum(AdminConversationPriorityDto)
  priority?: AdminConversationPriorityDto;
}

export class GetAdminConversationsDto {
  @IsOptional()
  @IsEnum(AdminConversationStatusDto)
  status?: AdminConversationStatusDto;

  @IsOptional()
  @IsEnum(AdminConversationCategoryDto)
  category?: AdminConversationCategoryDto;

  @IsOptional()
  @IsString()
  @IsUUID()
  adminId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Transform(({ value }) => (value ? parseInt(value, 10) : 20))
  limit?: number = 20;

  @IsOptional()
  @IsString()
  cursor?: string;
}

export class AdminConversationListDto {
  conversations!: AdminConversationDto[];
  hasMore!: boolean;
  nextCursor!: string | null;
}
