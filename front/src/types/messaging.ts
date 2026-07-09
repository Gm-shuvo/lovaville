'use client';

// Import backend DTOs for type consistency
import type {
  ConversationDto,
  ConversationListDto,
  ConversationParticipantDto,
  ConversationTypeDto,
  GroupMemberRoleDto,
  GroupPrivacyDto,
  MessageDto,
  MessageListDto,
  MessageMediaDto,
  MessageReactionEventDto,
  MessageStatusDto,
  MessageTypeDto,
} from '@app/common/client';

// Re-export backend types for consistency
export type {
  ConversationDto,
  ConversationListDto,
  ConversationParticipantDto,
  ConversationTypeDto,
  GroupMemberRoleDto,
  GroupPrivacyDto,
  MessageDto,
  MessageListDto,
  MessageMediaDto,
  MessageReactionEventDto,
  MessageStatusDto,
  MessageTypeDto
};

// Frontend-specific types
export interface ConversationWithLastMessage extends ConversationDto {
  lastMessage?: MessageDto;
  unreadCount: number;
}

export interface MessageWithSender extends MessageDto {
  senderName?: string;
  senderAvatar?: string;
}

export interface TypingUser {
  userId: string;
  userName: string;
  conversationId: string;
  timestamp: Date;
}

// Form types for creating conversations and messages
export interface CreateDirectConversationForm {
  recipientId: string;
  initialMessage?: string;
}

export interface CreateGroupConversationForm {
  name: string;
  description?: string;
  privacy: GroupPrivacyDto;
  maxMembers?: number;
  allowInvites?: boolean;
  initialMemberIds: string[];
  imageUrl?: string;
}

export interface SendMessageForm {
  conversationId: string;
  content?: string;
  type: MessageTypeDto;
  replyToId?: string;
  media?: File[];
}

// Media preview types
export interface MediaPreview {
  id: string;
  file: File;
  url: string; // Object URL for preview
  type: 'image' | 'video' | 'audio' | 'document';
  uploading?: boolean;
  uploaded?: boolean;
  error?: string;
}

export interface MediaUploadProgress {
  fileId: string;
  progress: number;
  status: 'uploading' | 'completed' | 'error';
}

export interface EditMessageForm {
  messageId: string;
  content: string;
}

export interface ReactToMessageForm {
  messageId: string;
  reactionType: 'LIKE' | 'LOVE' | 'HAHA' | 'WOW' | 'SAD' | 'ANGRY';
}

// UI State types
export interface MessagingUIState {
  selectedConversationId: string | null;
  isComposerFocused: boolean;
  isSidebarOpen: boolean;
  searchQuery: string;
  typingUsers: TypingUser[];
  unreadCounts: Record<string, number>;
}

export interface ConversationFilter {
  type?: ConversationTypeDto;
  hasUnread?: boolean;
  search?: string;
}

// Socket event types
export interface MessageSocketEvent {
  type: 'message_sent' | 'message_edited' | 'message_deleted' | 'message_reaction_added' | 'message_reaction_removed';
  conversationId: string;
  message?: MessageDto;
  messageId?: string;
  reaction?: MessageReactionEventDto;
  userId: string;
}

export interface ConversationSocketEvent {
  type: 'conversation_created' | 'conversation_updated' | 'participant_added' | 'participant_removed' | 'participant_left';
  conversation?: ConversationDto;
  conversationId: string;
  participant?: ConversationParticipantDto;
  userId: string;
}

export interface TypingSocketEvent {
  type: 'typing_start' | 'typing_stop';
  conversationId: string;
  userId: string;
  userName: string;
}

// Component prop types
export interface ConversationListProps {
  conversations: ConversationWithLastMessage[];
  selectedConversationId: string | null;
  onConversationSelect: (conversationId: string) => void;
  onNewConversation: () => void;
  loading?: boolean;
  className?: string;
}

export interface MessageThreadProps {
  conversationId: string;
  conversation?: ConversationWithLastMessage;
  messages: MessageWithSender[];
  onSendMessage: (content: string | undefined, type: MessageTypeDto, media?: File[]) => void;
  onEditMessage: (messageId: string, content: string) => void;
  onDeleteMessage: (messageId: string) => void;
  onReactToMessage: (messageId: string, reactionType: string) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
  onBackToConversations?: () => void;
  typingUsers: TypingUser[];
  loading?: boolean;
  className?: string;
  // Infinite scroll props
  fetchNextPage?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  // Edit state props
  editingMessageId?: string | null;
  editingContent?: string;
  onSaveEdit?: (messageId: string, newContent: string) => void;
  onCancelEdit?: () => void;
  isEditLoading?: boolean;
}

export interface MessageComposerProps {
  conversationId: string;
  onSendMessage: (content: string | undefined, type: MessageTypeDto, media?: File[]) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export interface MessageItemProps {
  message: MessageWithSender;
  isOwn: boolean;
  showAvatar?: boolean;
  showTimestamp?: boolean;
  onEdit?: (messageId: string, content: string) => void;
  onDelete?: (messageId: string) => void;
  onReact?: (messageId: string, reactionType: string) => void;
  className?: string;
}

// Error types
export interface MessagingError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

// Pagination types
export interface MessagePagination {
  hasMore: boolean;
  nextCursor?: string;
  loading: boolean;
}

export interface ConversationPagination {
  hasMore: boolean;
  nextCursor?: string;
  loading: boolean;
}
