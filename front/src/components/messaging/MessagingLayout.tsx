'use client';

import {
  useConversations,
  useCreateDirectConversation,
  useDeleteMessage,
  useEditMessage,
  useInfiniteMessages,
  useMarkMessagesRead,
  useReactToMessage,
  useSendMessage,
  useSetTypingIndicator,
} from '@/hooks/api/useMessagingApi';
import { useMessagingSocket } from '@/hooks/socket/useMessagingSocket';
import { useSocket } from '@/hooks/useSocket';
import { cn } from '@/lib/utils';
import type {
  ConversationWithLastMessage,
  MessageWithSender,
} from '@/types/messaging';
import { MessageListDto, MessageTypeDto } from '@app/common/client';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConversationList } from './ConversationList';
import { MessageThread } from './MessageThread';
import { NewConversationDialog } from './NewConversationDialog';

interface MessagingLayoutProps {
  className?: string;
}

/**
 * Main messaging layout component
 * Handles conversation selection, real-time updates, and mobile responsiveness
 */
export function MessagingLayout({ className }: MessagingLayoutProps) {
  const t = useTranslations('messaging');
  const socketContext = useSocket();
  const messagingSocket = useMessagingSocket(socketContext);
  const searchParams = useSearchParams();

  // Get URL parameters
  const conversationParam = searchParams.get('conversation');
  const userParam = searchParams.get('user');

  // State
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(conversationParam);
  const [showNewConversationDialog, setShowNewConversationDialog] = useState(false);
  const [isMobileThreadView, setIsMobileThreadView] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const lastMarkedConversationRef = useRef<string | null>(null);

  // Queries
  const {
    data: conversationsData,
    isLoading: conversationsLoading,
  } = useConversations();

  const {
    data: messagesData,
    isLoading: messagesLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteMessages(
    selectedConversationId || '',
    { limit: 20 },
    !!selectedConversationId
  );

  // Mutations
  const sendMessageMutation = useSendMessage();
  const editMessageMutation = useEditMessage();
  const deleteMessageMutation = useDeleteMessage();
  const reactToMessageMutation = useReactToMessage();
  const markMessagesReadMutation = useMarkMessagesRead();
  const setTypingIndicatorMutation = useSetTypingIndicator();
  const createDirectConversationMutation = useCreateDirectConversation();

  // Process conversations data
  const conversations: ConversationWithLastMessage[] = (conversationsData?.conversations || []).map(conv => ({
    ...conv,
    unreadCount: conv.unreadCount || 0,
  }));

  // Flatten all pages of messages into a single array (reverse pages to show oldest first)
  const messages: MessageWithSender[] = useMemo(() => {
    // messagesData from useInfiniteQuery has structure: { pages: MessageListDto[], pageParams: ... }
    const infiniteData = messagesData as { pages: MessageListDto[] } | undefined;
    if (!infiniteData?.pages) {
      return [];
    }

    // Flatten all messages from all pages
    const allMessages = [...infiniteData.pages].reverse().flatMap((page: MessageListDto) => page.messages);

    // Deduplicate messages by ID to prevent duplicate keys in React rendering
    const seenIds = new Set<string>();
    const uniqueMessages = allMessages.filter((message) => {
      if (seenIds.has(message.id)) {
        return false;
      }
      seenIds.add(message.id);
      return true;
    });

    return uniqueMessages;
  }, [messagesData]);

  // Get selected conversation data
  const selectedConversation = selectedConversationId
    ? conversations.find(conv => conv.id === selectedConversationId)
    : undefined;

  // Get typing users for selected conversation
  const typingUsers = selectedConversationId
    ? messagingSocket.getTypingUsersForConversation(selectedConversationId)
    : [];

  // Handle URL parameters - create conversation if user parameter is provided
  useEffect(() => {
    if (userParam && !conversationParam) {
      // Create a direct conversation with the specified user
      createDirectConversationMutation.mutate(
        { recipientId: userParam },
        {
          onSuccess: (conversation) => {
            setSelectedConversationId(conversation.id);
            setIsMobileThreadView(true);
            // Clear URL parameters by replacing the URL
            window.history.replaceState({}, '', '/messages');
          },
          onError: (error) => {
            console.error('Failed to create conversation:', error);
          },
        }
      );
    } else if (conversationParam) {
      // Set the conversation from URL parameter
      setSelectedConversationId(conversationParam);
      setIsMobileThreadView(true);
      // Clear URL parameters
      window.history.replaceState({}, '', '/messages');
    }
  }, [userParam, conversationParam, createDirectConversationMutation]);

  // Join conversation when selected
  useEffect(() => {
    if (selectedConversationId && socketContext.socket) {
      messagingSocket.joinConversation(selectedConversationId);

      return () => {
        messagingSocket.leaveConversation(selectedConversationId);
      };
    }
  }, [selectedConversationId, socketContext.socket, messagingSocket]);

  // Mark messages as read when conversation is selected (only when conversation changes)
  useEffect(() => {
    if (selectedConversationId &&
        messages.length > 0 &&
        lastMarkedConversationRef.current !== selectedConversationId) {

      const lastMessage = messages[messages.length - 1];
      markMessagesReadMutation.mutate({
        conversationId: selectedConversationId,
        lastMessageId: lastMessage.id,
      });

      // Update the ref to prevent duplicate calls
      lastMarkedConversationRef.current = selectedConversationId;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConversationId, messages.length]); // Only run when conversation changes or when messages are first loaded

  // Handle conversation selection
  const handleConversationSelect = useCallback((conversationId: string) => {
    // Reset the ref when selecting a new conversation
    lastMarkedConversationRef.current = null;
    setSelectedConversationId(conversationId);
    setIsMobileThreadView(true); // Show thread view on mobile
  }, []);

  // Handle back to conversation list (mobile)
  const handleBackToConversations = useCallback(() => {
    setIsMobileThreadView(false);
    setSelectedConversationId(null);
  }, []);

  // Handle new conversation
  const handleNewConversation = useCallback(() => {
    setShowNewConversationDialog(true);
  }, []);

  // Handle send message
  const handleSendMessage = useCallback((
    content: string | undefined,
    type: MessageTypeDto,
    media?: File[]
  ) => {
    if (!selectedConversationId) return;

    sendMessageMutation.mutate({
      conversationId: selectedConversationId,
      content,
      type,
      media,
    });
  }, [selectedConversationId, sendMessageMutation]);

  // Handle edit message
  const handleEditMessage = useCallback((messageId: string, currentContent: string) => {
    setEditingMessageId(messageId);
    setEditingContent(currentContent);
  }, []);

  // Handle save edit
  const handleSaveEdit = useCallback((messageId: string, newContent: string) => {
    editMessageMutation.mutate({
      messageId,
      content: newContent,
    }, {
      onSuccess: () => {
        setEditingMessageId(null);
        setEditingContent('');
      },
    });
  }, [editMessageMutation]);

  // Handle cancel edit
  const handleCancelEdit = useCallback(() => {
    setEditingMessageId(null);
    setEditingContent('');
  }, []);

  // Handle delete message
  const handleDeleteMessage = useCallback((messageId: string) => {
    deleteMessageMutation.mutate(messageId);
  }, [deleteMessageMutation]);

  // Handle react to message
  const handleReactToMessage = useCallback((messageId: string, reactionType: string) => {
    reactToMessageMutation.mutate({
      messageId,
      reactionType: reactionType as 'LIKE' | 'LOVE' | 'HAHA' | 'WOW' | 'SAD' | 'ANGRY',
    });
  }, [reactToMessageMutation]);

  // Handle typing indicators
  const handleTypingStart = useCallback(() => {
    if (!selectedConversationId) return;

    setTypingIndicatorMutation.mutate({
      conversationId: selectedConversationId,
      isTyping: true,
    });

    messagingSocket.startTyping(selectedConversationId);
  }, [selectedConversationId, setTypingIndicatorMutation, messagingSocket]);

  const handleTypingStop = useCallback(() => {
    if (!selectedConversationId) return;

    setTypingIndicatorMutation.mutate({
      conversationId: selectedConversationId,
      isTyping: false,
    });

    messagingSocket.stopTyping(selectedConversationId);
  }, [selectedConversationId, setTypingIndicatorMutation, messagingSocket]);

  // Handle create direct conversation
  const handleCreateDirectConversation = useCallback((recipientId: string, initialMessage?: string) => {
    createDirectConversationMutation.mutate(
      {
        recipientId,
        initialMessage,
      },
      {
        onSuccess: (conversation) => {
          setSelectedConversationId(conversation.id);
          setIsMobileThreadView(true);
          setShowNewConversationDialog(false);
        },
      }
    );
  }, [createDirectConversationMutation]);

  return (
    <div className={cn('flex h-full overflow-hidden messaging-layout relative bg-gradient-to-br from-purple-50/30 via-violet-50/20 to-indigo-50/30 dark:from-purple-950/20 dark:via-violet-950/10 dark:to-indigo-950/20', className)}>
      {/* Decorative blur circles */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-purple-300/10 dark:bg-purple-600/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-300/10 dark:bg-indigo-600/5 rounded-full blur-3xl pointer-events-none" />

      {/* Conversation List */}
      <div
        className={cn(
          // Mobile-first: full width, then sidebar on larger screens
          'w-full sm:w-80 md:w-96 lg:w-[400px] xl:w-[420px]',
          'border-r border-purple-200/50 dark:border-purple-800/30 flex-shrink-0',
          'bg-white/40 dark:bg-gray-900/40 backdrop-blur-xl',
          // Critical: Fix height to prevent expansion and ensure full height
          'h-full overflow-hidden',
          // Responsive visibility - improved breakpoints
          'sm:block',
          // Mobile navigation state
          isMobileThreadView ? 'hidden sm:block' : 'block',
          'relative z-10'
        )}
      >
        <ConversationList
          conversations={conversations}
          selectedConversationId={selectedConversationId}
          onConversationSelect={handleConversationSelect}
          onNewConversation={handleNewConversation}
          loading={conversationsLoading}
        />
      </div>

      {/* Message Thread */}
      <div
        className={cn(
          // Responsive flex behavior
          'flex-1 min-w-0',
          // Critical: Fix height to prevent expansion and ensure full height
          'h-full overflow-hidden',
          'bg-white/30 dark:bg-gray-900/30 backdrop-blur-sm',
          // Responsive visibility - improved mobile handling
          'sm:block',
          // Mobile navigation state
          isMobileThreadView ? 'block' : 'hidden sm:block',
          'relative z-10'
        )}
      >
        {selectedConversationId ? (
          <MessageThread
            conversationId={selectedConversationId}
            conversation={selectedConversation}
            messages={messages}
            onSendMessage={handleSendMessage}
            onEditMessage={handleEditMessage}
            onDeleteMessage={handleDeleteMessage}
            onReactToMessage={handleReactToMessage}
            onTypingStart={handleTypingStart}
            onTypingStop={handleTypingStop}
            onBackToConversations={handleBackToConversations}
            typingUsers={typingUsers}
            loading={messagesLoading}
            // Infinite scroll props
            fetchNextPage={fetchNextPage}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            // Edit state
            editingMessageId={editingMessageId}
            editingContent={editingContent}
            onSaveEdit={handleSaveEdit}
            onCancelEdit={handleCancelEdit}
            isEditLoading={editMessageMutation.isPending}
          />
        ) : (
          <div className="hidden sm:flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-lg font-medium text-foreground mb-2">
                {t('empty.selectConversation')}
              </div>
              <div className="text-sm text-muted-foreground">
                {t('empty.selectConversationDesc')}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* New Conversation Dialog */}
      <NewConversationDialog
        open={showNewConversationDialog}
        onOpenChange={setShowNewConversationDialog}
        onCreateDirectConversation={handleCreateDirectConversation}
      />
    </div>
  );
}
