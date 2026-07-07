// Messaging components
export { ChatManager, ChatManagerProvider, useChatManager } from './ChatManager';
export { ConversationList } from './ConversationList';
export { DraggableChat } from './DraggableChat';
export { MediaPreview } from './MediaPreview';
export { MessageButton, MessageButtonCompact, MessageButtonFull } from './MessageButton';
export { MessageComposer } from './MessageComposer';
export { MessageItem } from './MessageItem';
export { MessageThread } from './MessageThread';
export { MessagingDropdown } from './MessagingDropdown';
export { MessagingLayout } from './MessagingLayout';
export { NewConversationDialog } from './NewConversationDialog';

// Re-export types for convenience
export type {
    ConversationListProps, ConversationWithLastMessage, MessageComposerProps,
    MessageItemProps,
    MessageThreadProps, MessageWithSender,
    TypingUser
} from '@/types/messaging';
