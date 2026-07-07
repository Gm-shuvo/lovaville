'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useConversations,
  useCreateDirectConversation,
  useDeleteMessage,
  useEditMessage,
  useInfiniteMessages,
  useReactToMessage,
  useSendMessage,
  useSetTypingIndicator,
} from '@/hooks/api/useMessagingApi';
import { useMessagingSocket } from '@/hooks/socket/useMessagingSocket';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { createComponentLogger } from '@/lib/logger';
import { cn } from '@/lib/utils';
import type { MediaPreview, MessageWithSender, TypingUser } from '@/types/messaging';
import { ConversationTypeDto, MessageListDto, MessageTypeDto } from '@app/common/client';
import {
  ImageIcon,
  MessageCircle,
  Minus,
  PaperclipIcon,
  PlayIcon,
  SendIcon,
  X
} from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageEditDialog } from './MessageEditDialog';
import { MessageItem } from './MessageItem';
import { PresenceIndicator } from './PresenceIndicator';
import { useTranslations } from 'next-intl';

interface DraggableChatProps {
  recipientId: string;
  recipientName: string;
  recipientAvatar?: string;
  onClose: () => void;
  onMinimize: () => void;
  isMinimized?: boolean;
  initialPosition?: { x: number; y: number };
  zIndex?: number;
}

/**
 * Draggable chat box component for direct messaging
 * Appears as a floating window that can be dragged around the screen
 */
export function DraggableChat({
  recipientId,
  recipientName,
  recipientAvatar,
  onClose,
  onMinimize,
  isMinimized = false,
  initialPosition = { x: window.innerWidth - 350 - 20, y: window.innerHeight - 500 - 20 },
  zIndex = 1000,
}: DraggableChatProps) {
  const t = useTranslations('messaging');
  const logger = createComponentLogger('DraggableChat');
  const { userId: currentUserId } = useAuth();
  const socketContext = useSocket();
  const messagingSocket = useMessagingSocket(socketContext);

  // State
  const [position, setPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [optimisticMessages, setOptimisticMessages] = useState<MessageWithSender[]>([]);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [, setReplyingToMessage] = useState<MessageWithSender | null>(null);

  // Refs
  const chatRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isCreatingConversation = useRef(false);

  // Queries
  const {
    data: conversationsData,
    isLoading: conversationsLoading,
  } = useConversations();

  // Mutations
  const createDirectConversationMutation = useCreateDirectConversation();
  const sendMessageMutation = useSendMessage();
  const editMessageMutation = useEditMessage();
  const deleteMessageMutation = useDeleteMessage();
  const setTypingIndicatorMutation = useSetTypingIndicator();
  const reactToMessageMutation = useReactToMessage();

  // Log component mount - stabilize to prevent excessive logging
  useEffect(() => {
    logger.mount({ recipientId, recipientName });
    logger.debug('DraggableChat mounted', { recipientId, recipientName, recipientAvatar });
    return () => logger.unmount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps to only run on mount/unmount

  // Queries (only when we have a conversation)
  const {
    data: messagesData,
    isLoading: messagesLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteMessages(
    conversationId || '',
    { limit: 20 },
    !!conversationId
  );

  // Process messages - combine real messages with optimistic messages
  const messages: MessageWithSender[] = useMemo(() => {
    const infiniteData = messagesData as { pages: MessageListDto[] } | undefined;
    let realMessages: MessageWithSender[] = [];

    if (infiniteData?.pages) {
    // Flatten all messages from all pages
    const allMessages = [...infiniteData.pages].reverse().flatMap((page: MessageListDto) => page.messages);

    // Deduplicate messages by ID
    const seenIds = new Set<string>();
      realMessages = allMessages.filter((message) => {
      if (seenIds.has(message.id)) {
        return false;
      }
      seenIds.add(message.id);
      return true;
    });

      // Only log when there are actual changes to prevent spam
      if (realMessages.length > 0 && conversationId) {
        logger.debug('Processed messages', {
          conversationId,
          totalPages: infiniteData.pages.length,
          totalMessages: allMessages.length,
          uniqueMessages: realMessages.length,
          messageIds: realMessages.map(m => m.id).slice(0, 5) // Show first 5 IDs
        });
      }
    }

    // Combine real messages with optimistic messages
    const combinedMessages = [...realMessages, ...optimisticMessages];

    // Sort by creation date to ensure proper order
    return combinedMessages.sort((a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [messagesData, optimisticMessages, conversationId, logger]);

  // Get typing users for this conversation
  const typingUsers: TypingUser[] = conversationId
    ? messagingSocket.getTypingUsersForConversation(conversationId)
    : [];

  // Find existing conversation or create new one
  useEffect(() => {
    if (conversationId || isCreatingConversation.current || conversationsLoading) {
      return;
    }

    logger.debug('Looking for existing conversation', {
      recipientId,
      conversationsCount: conversationsData?.conversations?.length || 0
    });

    // Look for existing direct conversation with this recipient
    const existingConversation = conversationsData?.conversations?.find(conv => {
      const isDirectConversation = conv.type === ConversationTypeDto.DIRECT;
      const hasRecipient = conv.participants.some(p => p.userId === recipientId);

      logger.debug('Checking conversation', {
        conversationId: conv.id,
        type: conv.type,
        isDirectConversation,
        hasRecipient,
        participantIds: conv.participants.map(p => p.userId),
        recipientId
      });

      return isDirectConversation && hasRecipient;
    });

    if (existingConversation) {
      logger.info('Found existing conversation', {
        conversationId: existingConversation.id,
        participantCount: existingConversation.participants.length,
        lastMessage: existingConversation.lastMessage?.content || 'none'
      });
      setConversationId(existingConversation.id);
    } else {
      logger.info('No existing conversation found, creating new one', { recipientId });
      isCreatingConversation.current = true;

      createDirectConversationMutation.mutate(
        { recipientId },
        {
          onSuccess: (conversation) => {
            logger.info('Successfully created conversation', {
              conversationId: conversation.id,
              participantCount: conversation.participants.length
            });
            setConversationId(conversation.id);
            isCreatingConversation.current = false;
          },
          onError: (error) => {
            logger.error('Failed to create conversation', error);
            isCreatingConversation.current = false;
          },
        }
      );
    }
  }, [
    recipientId,
    conversationId,
    conversationsData,
    conversationsLoading,
    createDirectConversationMutation,
    logger
  ]);

  // Join conversation when created
  useEffect(() => {
    if (conversationId && socketContext.socket) {
      logger.debug('Joining conversation', { conversationId });
      messagingSocket.joinConversation(conversationId);

      return () => {
        logger.debug('Leaving conversation', { conversationId });
        messagingSocket.leaveConversation(conversationId);
      };
    }
  }, [conversationId, socketContext.socket, messagingSocket, logger]);

  // Track message count to detect new messages vs loaded messages
  const previousMessageCount = useRef(messages.length);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [preservedScrollPosition, setPreservedScrollPosition] = useState<number | null>(null);

  // Auto-scroll to bottom only when new messages are sent/received (not when loading more)
  useEffect(() => {
    const currentCount = messages.length;
    const previousCount = previousMessageCount.current;

    // Only auto-scroll if:
    // 1. We have messages and the component is not minimized
    // 2. The message count increased (new message arrived)
    // 3. shouldAutoScroll is true (user hasn't scrolled up to view history)
    if (messagesEndRef.current && !isMinimized && currentCount > previousCount && shouldAutoScroll) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }

    previousMessageCount.current = currentCount;
  }, [messages.length, isMinimized, shouldAutoScroll]);

  // Reset auto-scroll when conversation changes
  useEffect(() => {
    setShouldAutoScroll(true);
    previousMessageCount.current = 0;
    setPreservedScrollPosition(null);
  }, [conversationId]);

  // Restore scroll position after loading more messages
  useEffect(() => {
    if (preservedScrollPosition !== null && !isFetchingNextPage) {
      const viewport = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement;
      if (viewport) {
        // Calculate new scroll position accounting for newly loaded content
        const newScrollTop = viewport.scrollHeight - (viewport.scrollHeight - preservedScrollPosition);
        viewport.scrollTop = Math.max(0, newScrollTop);
      }
      setPreservedScrollPosition(null);
    }
  }, [preservedScrollPosition, isFetchingNextPage]);

  // Enhanced dragging with smooth performance
  const dragState = useRef({
    isDragging: false,
    startX: 0,
    startY: 0,
    startPosition: { x: 0, y: 0 },
    animationFrame: null as number | null,
  });

  // Handle both mouse and touch events for smooth dragging
  const handleDragStart = useCallback((clientX: number, clientY: number) => {
    dragState.current = {
      isDragging: true,
      startX: clientX,
      startY: clientY,
      startPosition: { ...position },
      animationFrame: null,
    };

    setIsDragging(true);

    // Add dragging class for visual feedback
    if (chatRef.current) {
      chatRef.current.style.transition = 'none';
      chatRef.current.style.cursor = 'grabbing';
      chatRef.current.style.transform = 'scale(1.02)'; // Slight scale for feedback
      chatRef.current.style.boxShadow = '0 25px 50px -12px rgba(0, 0, 0, 0.25)'; // Enhanced shadow
    }
  }, [position]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Only allow dragging from header area
    if (!headerRef.current?.contains(e.target as Node)) return;

    e.preventDefault();
    handleDragStart(e.clientX, e.clientY);
  }, [handleDragStart]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    // Only allow dragging from header area
    if (!headerRef.current?.contains(e.target as Node)) return;

    e.preventDefault();
    const touch = e.touches[0];
    handleDragStart(touch.clientX, touch.clientY);
  }, [handleDragStart]);

  // Unified drag move handler for both mouse and touch
  const handleDragMove = useCallback((clientX: number, clientY: number) => {
    if (!dragState.current.isDragging) return;

    // Cancel previous animation frame if it exists
    if (dragState.current.animationFrame) {
      cancelAnimationFrame(dragState.current.animationFrame);
    }

    // Use requestAnimationFrame for smooth 60fps updates
    dragState.current.animationFrame = requestAnimationFrame(() => {
      const deltaX = clientX - dragState.current.startX;
      const deltaY = clientY - dragState.current.startY;

      const newX = dragState.current.startPosition.x + deltaX;
      const newY = dragState.current.startPosition.y + deltaY;

      // Keep chat box within viewport bounds with smooth constraints
      const chatWidth = 384; // w-96 = 384px
      const chatHeight = isMinimized ? 48 : 600; // h-12 = 48px, h-[600px] = 600px
      const padding = 10; // Small padding from edges

      const constrainedX = Math.max(padding, Math.min(newX, window.innerWidth - chatWidth - padding));
      const constrainedY = Math.max(padding, Math.min(newY, window.innerHeight - chatHeight - padding));

    setPosition({
        x: constrainedX,
        y: constrainedY,
      });
    });
  }, [isMinimized]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    handleDragMove(e.clientX, e.clientY);
  }, [handleDragMove]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    e.preventDefault(); // Prevent scrolling
    const touch = e.touches[0];
    handleDragMove(touch.clientX, touch.clientY);
  }, [handleDragMove]);

  const handleDragEnd = useCallback(() => {
    if (!dragState.current.isDragging) return;

    dragState.current.isDragging = false;
    setIsDragging(false);

    // Cancel any pending animation frame
    if (dragState.current.animationFrame) {
      cancelAnimationFrame(dragState.current.animationFrame);
      dragState.current.animationFrame = null;
    }

    // Restore styles with smooth bounce transition
    if (chatRef.current) {
      chatRef.current.style.transition = 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease-out';
      chatRef.current.style.cursor = '';
      chatRef.current.style.transform = 'scale(1)'; // Smooth scale back to normal
      chatRef.current.style.boxShadow = '';

      // Remove transition after animation completes
      setTimeout(() => {
        if (chatRef.current) {
          chatRef.current.style.transition = '';
          chatRef.current.style.transform = '';
        }
      }, 300);
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    handleDragEnd();
  }, [handleDragEnd]);

  const handleTouchEnd = useCallback(() => {
    handleDragEnd();
  }, [handleDragEnd]);

  // Enhanced global event handling for both mouse and touch
  useEffect(() => {
    if (isDragging) {
      // Add event listeners with passive: false for better performance
      document.addEventListener('mousemove', handleMouseMove, { passive: false });
      document.addEventListener('mouseup', handleMouseUp, { passive: false });
      document.addEventListener('touchmove', handleTouchMove, { passive: false });
      document.addEventListener('touchend', handleTouchEnd, { passive: false });

      // Prevent text selection and scrolling during drag
      document.body.style.userSelect = 'none';
      document.body.style.webkitUserSelect = 'none';
      document.body.style.touchAction = 'none';

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.removeEventListener('touchmove', handleTouchMove);
        document.removeEventListener('touchend', handleTouchEnd);

        // Restore user interaction
        document.body.style.userSelect = '';
        document.body.style.webkitUserSelect = '';
        document.body.style.touchAction = '';

        // Clean up any pending animation frame
        if (dragState.current.animationFrame) {
          cancelAnimationFrame(dragState.current.animationFrame);
        }
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp, handleTouchMove, handleTouchEnd]);

  // Handle send message with optimistic updates
  const handleSendMessage = useCallback((
    content: string | undefined,
    type: MessageTypeDto,
    media?: File[]
  ) => {
    if (!conversationId) {
      logger.warn('Attempted to send message without conversationId', { content, type });
      return;
    }

    logger.debug('Sending message', { conversationId, content, type, mediaCount: media?.length || 0 });

    // Create optimistic message for instant display
    const optimisticMessage: MessageWithSender = {
      id: `temp-${Date.now()}-${Math.random()}`,
      conversationId,
      senderId: currentUserId || 'current-user',
      senderName: 'You',
      senderAvatar: undefined,
      content: content || undefined,
      type,
      isEdited: false,
      isSystemMessage: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      media: media ? media.map((file, index) => ({
        fileKey: `temp-${index}`,
        url: URL.createObjectURL(file),
        filename: file.name,
        mimeType: file.type,
        fileSize: file.size,
        order: index,
      })) : [],
      reactions: [],
      deliveryStatus: [],
    };

    // Add optimistic message to the messages array immediately
    setOptimisticMessages(prev => [...prev, optimisticMessage]);

    // Ensure auto-scroll is enabled for new messages
    setShouldAutoScroll(true);

    sendMessageMutation.mutate({
      conversationId,
      content,
      type,
      media,
    }, {
      onSuccess: () => {
        // Remove optimistic message when real message arrives
        setOptimisticMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
      },
      onError: () => {
        // Remove optimistic message on error
        setOptimisticMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
      },
    });
  }, [conversationId, currentUserId, sendMessageMutation, logger]);

  // Handle send message with reply
  useCallback((
    content: string | undefined,
    type: MessageTypeDto,
    media: File[] | undefined,
    replyToId: string
  ) => {
    if (!conversationId) {
      logger.warn('Attempted to send reply without conversationId', { content, type, replyToId });
      return;
    }

    logger.info('Sending reply message', {
      conversationId,
      content,
      type,
      replyToId,
      mediaCount: media?.length || 0,
      replyToMessage: messages.find(m => m.id === replyToId)?.content
    });

    // Create optimistic reply message
    const optimisticMessage: MessageWithSender = {
      id: `temp-${Date.now()}-${Math.random()}`,
      conversationId,
      senderId: currentUserId || 'current-user',
      senderName: 'You',
      senderAvatar: undefined,
      content: content || undefined,
      type,
      isEdited: false,
      isSystemMessage: false,
      replyToId, // Include reply reference
      createdAt: new Date(),
      updatedAt: new Date(),
      media: media ? media.map((file, index) => ({
        fileKey: `temp-${index}`,
        url: URL.createObjectURL(file),
        filename: file.name,
        mimeType: file.type,
        fileSize: file.size,
        order: index,
      })) : [],
      reactions: [],
      deliveryStatus: [],
    };

    // Add optimistic message immediately
    setOptimisticMessages(prev => [...prev, optimisticMessage]);
    setShouldAutoScroll(true);

    sendMessageMutation.mutate({
      conversationId,
      content,
      type,
      media,
      replyToId, // Include replyToId in the API call
    }, {
      onSuccess: () => {
        setOptimisticMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
      },
      onError: () => {
        setOptimisticMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
      },
    });
  }, [conversationId, currentUserId, messages, sendMessageMutation, logger]);

  // Handle typing indicators
  const handleTypingStart = useCallback(() => {
    if (!conversationId) return;

    setTypingIndicatorMutation.mutate({
      conversationId,
      isTyping: true,
    });

    messagingSocket.startTyping(conversationId);
  }, [conversationId, setTypingIndicatorMutation, messagingSocket]);

  const handleTypingStop = useCallback(() => {
    if (!conversationId) return;

    setTypingIndicatorMutation.mutate({
      conversationId,
      isTyping: false,
    });

    messagingSocket.stopTyping(conversationId);
  }, [conversationId, setTypingIndicatorMutation, messagingSocket]);

  // Handle message reactions
  const handleReactToMessage = useCallback((messageId: string, reactionType: string) => {
    logger.debug('Reacting to message', { messageId, reactionType });

    reactToMessageMutation.mutate({
      messageId,
      reactionType: reactionType as 'LIKE' | 'LOVE' | 'HAHA' | 'WOW' | 'SAD' | 'ANGRY',
    });
  }, [reactToMessageMutation, logger]);

  // Handle start editing
  const handleStartEdit = useCallback((messageId: string, currentContent: string) => {
    logger.info('Starting edit for message', {
      messageId,
      currentContent,
      messageExists: messages.some(m => m.id === messageId)
    });
    setEditingMessageId(messageId);
    setEditingContent(currentContent);
  }, [logger, messages]);


  // Handle cancel edit
  const handleCancelEdit = useCallback(() => {
    setEditingMessageId(null);
    setEditingContent('');
  }, []);

  // Handle message deletion
  const handleDeleteMessage = useCallback((messageId: string) => {
    logger.debug('Deleting message', { messageId });

    deleteMessageMutation.mutate(messageId);
  }, [deleteMessageMutation, logger]);

  // Handle message reply - not currently used but available for future
  useCallback((messageId: string) => {
    const message = messages.find(m => m.id === messageId);
    if (message) {
      logger.info('Setting reply to message', {
        messageId,
        content: message.content,
        senderName: message.senderName,
        senderId: message.senderId
      });
      setReplyingToMessage(message);
    } else {
      logger.warn('Message not found for reply', { messageId, availableMessages: messages.map(m => m.id) });
    }
  }, [messages, logger]);

  // Handle cancel reply - not currently used but available for future
  useCallback(() => {
    setReplyingToMessage(null);
  }, []);

  return (
    <div
      ref={chatRef}
      className={cn(
        'fixed bg-white/90 dark:bg-gray-900/90 border-2 border-purple-200/50 dark:border-purple-800/50 rounded-2xl shadow-2xl',
        'select-none overflow-hidden', // Prevent text selection during drag and handle overflow
        'backdrop-blur-xl', // Enhanced glassmorphism effect
        'will-change-transform', // Optimize for transforms
        isMinimized ? 'w-80 h-12' : 'w-96 h-[600px]', // Slightly larger for better UX
        isDragging ? 'cursor-grabbing transition-none' : 'transition-all duration-200 ease-out'
      )}
      style={{
        left: position.x,
        top: position.y,
        zIndex,
        boxShadow: isDragging
          ? '0 25px 50px -12px rgba(147, 51, 234, 0.4), 0 20px 25px -5px rgba(99, 102, 241, 0.3)'
          : '0 20px 25px -5px rgba(147, 51, 234, 0.2), 0 10px 10px -5px rgba(99, 102, 241, 0.1)',
      }}
    >
      {/* Header */}
      <div
        ref={headerRef}
        className={cn(
          'flex items-center justify-between px-4 py-3 cursor-grab touch-none',
          'border-b border-purple-200/50 dark:border-purple-800/50',
          'bg-gradient-to-r from-purple-600 via-violet-500 to-indigo-500',
          'transition-all duration-200',
          isDragging && 'cursor-grabbing'
        )}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="relative">
            <Avatar className="h-9 w-9 ring-2 ring-white/50">
            <AvatarImage src={recipientAvatar} alt={recipientName} />
              <AvatarFallback className="text-sm font-medium bg-white/20 text-white">
              {recipientName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
            {/* Real-time presence indicator */}
            <PresenceIndicator userId={recipientId} size="md" />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm text-white truncate">{recipientName}</h3>
            {typingUsers.length > 0 && !isMinimized ? (
              <p className="text-xs text-white/90 animate-pulse">{t('status.typing')}</p>
            ) : (
              <p className="text-xs text-white/70">{t('status.activeNow')}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onMinimize}
            className="h-7 w-7 p-0 text-white/80 hover:text-white hover:bg-white/10"
          >
            <Minus className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-7 w-7 p-0 text-white/80 hover:text-white hover:bg-red-500/30"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Chat Content - Hidden when minimized */}
      {!isMinimized && (
        <div className="flex flex-col h-[calc(600px-60px)]">
          {/* Messages Area */}
          <div className="flex-1 overflow-hidden">
            <ScrollArea ref={scrollAreaRef} className="h-full">
              <div className="p-4 space-y-4">
            {messagesLoading ? (
              // Loading state
                  <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-16 w-3/4 rounded-2xl" />
                    </div>
                  </div>
                ))}
              </div>
            ) : messages.length === 0 ? (
              // Empty state
                  <div className="flex flex-col items-center justify-center h-full py-16">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500/20 to-indigo-500/20 flex items-center justify-center mb-4">
                      <MessageCircle className="h-8 w-8 text-purple-600 dark:text-purple-400" />
                    </div>
                    <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">{t('empty.startConversationWith')}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 text-center max-w-[200px]">
                      {t('empty.sendMessageTo', { name: recipientName })}
                </p>
              </div>
            ) : (
              // Messages list
                  <div className="space-y-1">
                {/* Load more indicator */}
                {hasNextPage && (
                      <div className="flex justify-center py-2 mb-4">
                    {isFetchingNextPage ? (
                          <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 text-xs px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-900/30">
                        <div className="h-3 w-3 border border-purple-600 dark:border-purple-400 border-t-transparent rounded-full animate-spin" />
                            {t('actions.loadingOlder')}
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                            onClick={() => {
                              // Preserve current scroll position before loading more
                              const viewport = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement;
                              if (viewport) {
                                setPreservedScrollPosition(viewport.scrollTop);
                              }

                              // Disable auto-scroll when loading more messages
                              setShouldAutoScroll(false);
                              fetchNextPage?.();
                            }}
                            className="h-8 text-xs px-3 rounded-full bg-purple-50 dark:bg-purple-900/30 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-300"
                          >
                            {t('actions.loadMore')}
                      </Button>
                    )}
                  </div>
                )}

                {messages.map((message, index) => {
                      const isOwn = message.senderId === currentUserId;
                  const showAvatar = index === 0 || messages[index - 1]?.senderId !== message.senderId;

                      return (
                        <div key={message.id} className="mb-1">
                          <MessageItem
                            message={message}
                            isOwn={isOwn}
                            showAvatar={showAvatar}
                            showTimestamp={false}
                            onEdit={handleStartEdit}
                            onDelete={handleDeleteMessage}
                            onReact={handleReactToMessage}
                            className="px-0" // Remove extra padding in chat box
                          />
                        </div>
                      );
                })}

                {/* Typing indicator */}
                {typingUsers.length > 0 && (
                      <div className="flex gap-2 items-center">
                        <div className="w-8 flex justify-center">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={recipientAvatar} alt={recipientName} />
                      <AvatarFallback className="text-xs">
                        {recipientName.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                        </div>
                        <div className="bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-900/30 dark:to-indigo-900/30 text-purple-700 dark:text-purple-300 px-3 py-2 rounded-2xl rounded-bl-md flex items-center gap-2 border border-purple-200/50 dark:border-purple-800/50">
                      <span className="text-xs">{t('status.typingIndicator')}</span>
                      <div className="flex gap-1">
                        <div className="h-1 w-1 bg-purple-600 dark:bg-purple-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <div className="h-1 w-1 bg-purple-600 dark:bg-purple-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <div className="h-1 w-1 bg-purple-600 dark:bg-purple-400 rounded-full animate-bounce" />
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
              </div>
          </ScrollArea>
          </div>

          {/* Edit Message Dialog */}
          {editingMessageId && (
            <MessageEditDialog
              messageId={editingMessageId}
              currentContent={editingContent}
              onSave={(messageId, newContent) => {
                editMessageMutation.mutate({
                  messageId,
                  content: newContent,
                }, {
                  onSuccess: () => {
                    setEditingMessageId(null);
                    setEditingContent('');
                  },
                });
              }}
              onCancel={handleCancelEdit}
              isLoading={editMessageMutation.isPending}
            />
          )}

          {/* Reply Preview - Hidden for now */}
          {/* {replyingToMessage && (
            <div className="border-t border-border/50 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 dark:from-blue-950/20 dark:to-indigo-950/20 p-4">
              ...reply preview content...
            </div>
          )} */}

          {/* Message Composer */}
          <div className="border-t border-purple-200/50 dark:border-purple-800/50 bg-gradient-to-br from-purple-50/50 to-indigo-50/50 dark:from-purple-950/20 dark:to-indigo-950/20 p-3">
            <ChatMessageComposer
              recipientName={recipientName}
              onSendMessage={handleSendMessage}
              onTypingStart={handleTypingStart}
              onTypingStop={handleTypingStop}
              disabled={!conversationId || sendMessageMutation.isPending}
            />
          </div>
        </div>
      )}

      {/* Subtle drag handle indicator */}
      <div className="absolute top-1 left-1/2 transform -translate-x-1/2 opacity-20 hover:opacity-40 transition-opacity">
        <div className="w-8 h-1 bg-white rounded-full" />
      </div>
    </div>
  );
}

/**
 * Simplified message composer for chat box
 */
interface ChatMessageComposerProps {
  recipientName: string;
  onSendMessage: (content: string | undefined, type: MessageTypeDto, media?: File[]) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
  disabled?: boolean;
}

// Simple UUID generator for client-side use
const generateId = () => Math.random().toString(36).substring(2) + Date.now().toString(36);

function ChatMessageComposer({
  recipientName,
  onSendMessage,
  onTypingStart,
  onTypingStop,
  disabled = false,
}: ChatMessageComposerProps) {
  const t = useTranslations('messaging');
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [mediaPreview, setMediaPreview] = useState<MediaPreview[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Handle typing indicators
  const handleTypingStart = useCallback(() => {
    if (!isTyping) {
      setIsTyping(true);
      onTypingStart?.();
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      onTypingStop?.();
    }, 3000);
  }, [isTyping, onTypingStart, onTypingStop]);

  const handleTypingStop = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    setIsTyping(false);
    onTypingStop?.();
  }, [onTypingStop]);

  // Handle input change
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setMessage(value);

    if (value.trim()) {
      handleTypingStart();
    } else {
      handleTypingStop();
    }
  }, [handleTypingStart, handleTypingStop]);

  // Get media type based on files
  const getMessageType = useCallback((files: File[]): MessageTypeDto => {
    if (files.length === 0) return MessageTypeDto.TEXT;

    const firstFile = files[0];
    if (firstFile.type.startsWith('image/')) return MessageTypeDto.IMAGE;
    if (firstFile.type.startsWith('video/')) return MessageTypeDto.VIDEO;
    if (firstFile.type.startsWith('audio/')) return MessageTypeDto.AUDIO;
    return MessageTypeDto.DOCUMENT;
  }, []);

  // Add files to preview
  const addFilesToPreview = useCallback((files: File[]) => {
    const newPreviews: MediaPreview[] = files.map(file => {
      const url = URL.createObjectURL(file);
      let type: MediaPreview['type'] = 'document';

      if (file.type.startsWith('image/')) type = 'image';
      else if (file.type.startsWith('video/')) type = 'video';
      else if (file.type.startsWith('audio/')) type = 'audio';

      return {
        id: generateId(),
        file,
        url,
        type,
        uploading: false,
        uploaded: false,
      };
    });

    setMediaPreview(prev => [...prev, ...newPreviews]);
  }, []);

  // Remove media from preview
  const removeMediaPreview = useCallback((id: string) => {
    setMediaPreview(prev => {
      const item = prev.find(p => p.id === id);
      if (item) {
        URL.revokeObjectURL(item.url); // Clean up object URL
      }
      return prev.filter(p => p.id !== id);
    });
  }, []);

  // Handle file attachment
  const handleImageAttachment = useCallback(() => {
    imageInputRef.current?.click();
  }, []);

  // Handle file input change
  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      addFilesToPreview(files);
    }
    // Reset input value to allow selecting the same file again
    e.target.value = '';
  }, [addFilesToPreview]);

  // Handle send message
  const handleSendMessage = useCallback(() => {
    const trimmedMessage = message.trim();
    const hasMedia = mediaPreview.length > 0;

    if (!trimmedMessage && !hasMedia) return;
    if (disabled) return;

    const mediaFiles = mediaPreview.map(preview => preview.file);
    const messageType = hasMedia ? getMessageType(mediaFiles) : MessageTypeDto.TEXT;

    onSendMessage(trimmedMessage || undefined, messageType, mediaFiles);
    setMessage('');
    setMediaPreview([]);
    handleTypingStop();

    // Focus back to input
    inputRef.current?.focus();
  }, [message, mediaPreview, disabled, onSendMessage, handleTypingStop, getMessageType]);

  // Handle key press
  const handleKeyPress = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }, [handleSendMessage]);

  return (
    <div className="space-y-3">
      {/* Media preview */}
      {mediaPreview.length > 0 && (
        <ChatMediaPreview
          media={mediaPreview}
          onRemove={removeMediaPreview}
        />
      )}

      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="*/*"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Input area */}
      <div className="flex items-center gap-2">
        {/* Attachment button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleImageAttachment}
          disabled={disabled}
          className="h-9 w-9 p-0 text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30"
        >
          <ImageIcon className="h-4 w-4" />
          <span className="sr-only">{t('composer.attachImage')}</span>
        </Button>

        <div className="flex-1">
          <input
            ref={inputRef}
            type="text"
            value={message}
            onChange={handleInputChange}
            onKeyDown={handleKeyPress}
              placeholder={t('composer.placeholderTo', { name: recipientName })}
            disabled={disabled}
            className={cn(
              'w-full px-3 py-2 text-sm rounded-full border border-purple-200/50 dark:border-purple-800/50',
              'bg-white/50 dark:bg-gray-900/50 placeholder:text-gray-400 dark:placeholder:text-gray-500',
              'text-gray-900 dark:text-gray-100',
              'focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'transition-all duration-200'
            )}
            />
          </div>

        <Button
          onClick={handleSendMessage}
          disabled={disabled || (!message.trim() && mediaPreview.length === 0)}
          size="sm"
          className={cn(
            'h-9 w-9 p-0 rounded-full',
            'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700',
            'text-white shadow-lg shadow-purple-500/30',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'transition-all duration-200',
            (message.trim() || mediaPreview.length > 0) ? 'scale-100' : 'scale-95'
          )}
        >
          <SendIcon className="h-4 w-4" />
          <span className="sr-only">{t('composer.sendMessage')}</span>
        </Button>
      </div>
    </div>
  );
}


/**
 * Media preview component for chat composer
 */
interface ChatMediaPreviewProps {
  media: MediaPreview[];
  onRemove: (id: string) => void;
}

function ChatMediaPreview({ media, onRemove }: ChatMediaPreviewProps) {
  if (media.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 p-2 bg-gradient-to-br from-purple-50/50 to-indigo-50/50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-lg border border-purple-200/30 dark:border-purple-800/30">
      {media.map((item) => (
        <div key={item.id} className="relative group">
          <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-purple-200/50 dark:border-purple-800/50 bg-white/50 dark:bg-gray-900/50">
            {/* Remove button */}
            <Button
              variant="destructive"
              size="sm"
              onClick={() => onRemove(item.id)}
              className="absolute -top-1 -right-1 h-5 w-5 p-0 rounded-full z-10 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
            >
              <X className="h-3 w-3" />
            </Button>

            {/* Preview content */}
            {item.type === 'image' && (
              <Image
                src={item.url}
                alt={item.file.name}
                fill
                className="object-cover"
              />
            )}

            {item.type === 'video' && (
              <div className="relative w-full h-full">
                <video
                  src={item.url}
                  className="w-full h-full object-cover"
                  muted
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <PlayIcon className="h-4 w-4 text-white" />
                </div>
              </div>
            )}

            {(item.type === 'audio' || item.type === 'document') && (
              <div className="flex items-center justify-center h-full">
                <PaperclipIcon className="h-6 w-6 text-muted-foreground" />
              </div>
            )}

            {/* Upload progress overlay */}
            {item.uploading && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
