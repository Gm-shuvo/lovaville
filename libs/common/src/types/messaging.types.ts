/**
 * Client-Safe Messaging Types
 *
 * These are type-only definitions extracted from messaging DTOs
 * without class-validator decorators to avoid reflect-metadata issues in the frontend.
 */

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
// Type-Only Interfaces (no decorators)
// ============================================================

export interface MessageMediaDto {
  fileKey: string;
  url: string;
  filename: string;
  mimeType: string;
  fileSize: number;
  width?: number;
  height?: number;
  duration?: number;
  thumbnail?: string;
  order?: number;
}

export interface SendMessageDto {
  conversationId: string;
  content?: string;
  type?: MessageTypeDto;
  replyToId?: string;
  forwardedFromId?: string;
  media?: MessageMediaDto[];
}

export interface EditMessageDto {
  messageId: string;
  content: string;
}

export interface DeleteMessageDto {
  messageId: string;
}

export interface ReactToMessageDto {
  messageId: string;
  reactionType: string;
}

export interface MarkMessagesReadDto {
  conversationId: string;
  lastMessageId?: string;
}

export interface CreateDirectConversationDto {
  recipientId: string;
  initialMessage?: string;
  initialMedia?: MessageMediaDto[];
}

export interface CreateGroupConversationDto {
  name: string;
  description?: string;
  imageUrl?: string;
  privacy: GroupPrivacyDto;
  maxMembers?: number;
  allowInvites?: boolean;
  initialMemberIds: string[];
}

export interface UpdateGroupConversationDto {
  conversationId: string;
  name?: string;
  description?: string;
  imageUrl?: string;
  privacy?: GroupPrivacyDto;
  maxMembers?: number;
  allowInvites?: boolean;
}

export interface AddGroupMembersDto {
  conversationId: string;
  userIds: string[];
}

export interface RemoveGroupMemberDto {
  conversationId: string;
  userId: string;
}

export interface UpdateMemberRoleDto {
  conversationId: string;
  userId: string;
  role: GroupMemberRoleDto;
}

export interface LeaveConversationDto {
  conversationId: string;
}

export interface GetConversationsDto {
  type?: ConversationTypeDto;
  cursor?: string;
  limit?: number;
  includeArchived?: boolean;
}

export interface GetMessagesDto {
  conversationId: string;
  cursor?: string;
  limit?: number;
  messageType?: MessageTypeDto;
}

export interface SearchMessagesDto {
  conversationId: string;
  query: string;
  cursor?: string;
  limit?: number;
}

export interface UpdateConversationSettingsDto {
  conversationId: string;
  isMuted?: boolean;
  muteUntil?: string;
  customName?: string;
  isPinned?: boolean;
  isArchived?: boolean;
  isBlocked?: boolean;
}

export interface SetTypingIndicatorDto {
  conversationId: string;
  isTyping: boolean;
}

// ============================================================
// Response Interfaces
// ============================================================

export interface ConversationParticipantDto {
  id: string;
  userId: string;
  slug?: string;
  role?: GroupMemberRoleDto;
  isActive: boolean;
  canSendMessages: boolean;
  notifications: boolean;
  lastReadAt?: Date;
  lastReadMessageId?: string;
  joinedAt: Date;
  leftAt?: Date;
  invitedBy?: string;
}

export interface MessageDto {
  id: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  senderAvatar?: string;
  content?: string;
  type: MessageTypeDto;
  isEdited: boolean;
  editedAt?: Date;
  deletedAt?: Date;
  isSystemMessage: boolean;
  replyToId?: string;
  replyTo?: MessageDto;
  forwardedFromId?: string;
  forwardedFrom?: MessageDto;
  createdAt: Date;
  updatedAt: Date;
  media: MessageMediaDto[];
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

export interface ConversationDto {
  id: string;
  type: ConversationTypeDto;
  name?: string;
  description?: string;
  imageUrl?: string;
  privacy?: GroupPrivacyDto;
  maxMembers?: number;
  allowInvites: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastMessageAt?: Date;
  participants: ConversationParticipantDto[];
  lastMessage?: MessageDto;
  unreadCount?: number;
  settings?: {
    isMuted: boolean;
    muteUntil?: Date;
    customName?: string;
    isPinned: boolean;
    isArchived: boolean;
    isBlocked: boolean;
  };
}

export interface ConversationListDto {
  conversations: ConversationDto[];
  hasMore: boolean;
  nextCursor?: string;
}

export interface MessageListDto {
  messages: MessageDto[];
  hasMore: boolean;
  nextCursor?: string;
}

export interface TypingIndicatorDto {
  conversationId: string;
  userId: string;
  isTyping: boolean;
  updatedAt: Date;
}

// ============================================================
// Real-time Event Interfaces
// ============================================================

export interface MessageSentEventDto {
  message: MessageDto;
  conversationId: string;
  senderId: string;
}

export interface MessageEditedEventDto {
  messageId: string;
  conversationId: string;
  content: string;
  editedAt: Date;
}

export interface MessageDeletedEventDto {
  messageId: string;
  conversationId: string;
  deletedAt: Date;
}

export interface MessageReactionEventDto {
  messageId: string;
  conversationId: string;
  userId: string;
  reactionType: string;
  action: 'added' | 'removed';
}

export interface ConversationUpdatedEventDto {
  conversation: ConversationDto;
  updatedFields: string[];
}

export interface ParticipantJoinedEventDto {
  conversationId: string;
  participant: ConversationParticipantDto;
  invitedBy?: string;
}

export interface ParticipantLeftEventDto {
  conversationId: string;
  userId: string;
  leftAt: Date;
}

export interface TypingEventDto {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

// ============================================================
// Admin Conversation Types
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

export interface CreateAdminConversationDto {
  category: AdminConversationCategoryDto;
  initialMessage: string;
}

export interface AdminConversationDto {
  id: string;
  conversationId: string;
  adminId: string | null;
  userId: string;
  userName?: string;
  userEmail?: string;
  userAvatar?: string;
  category: AdminConversationCategoryDto;
  status: AdminConversationStatusDto;
  priority: AdminConversationPriorityDto;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt: Date | null;
  conversation?: ConversationDto;
}

export interface UpdateAdminConversationDto {
  adminId?: string;
  status?: AdminConversationStatusDto;
  priority?: AdminConversationPriorityDto;
}

export interface GetAdminConversationsDto {
  status?: AdminConversationStatusDto;
  category?: AdminConversationCategoryDto;
  adminId?: string;
  limit?: number;
  cursor?: string;
}

export interface AdminConversationListDto {
  conversations: AdminConversationDto[];
  hasMore: boolean;
  nextCursor: string | null;
}
