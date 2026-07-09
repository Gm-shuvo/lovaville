'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { LogCategory, logger } from '@/lib/logger';
import { cn } from '@/lib/utils';
import type { MessageThreadProps, TypingUser } from '@/types/messaging';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import isYesterday from 'dayjs/plugin/isYesterday';
import { ArrowLeftIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageComposer } from './MessageComposer';
import { MessageEditDialog } from './MessageEditDialog';
import { MessageItem } from './MessageItem';
import { PresenceIndicator } from './PresenceIndicator';

// Initialize dayjs plugins
dayjs.extend(isToday);
dayjs.extend(isYesterday);

/**
 * Message thread component showing conversation messages
 * Mobile-first design with auto-scroll and typing indicators
 */
export function MessageThread({
  conversationId,
  conversation,
  messages,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onReactToMessage,
  onTypingStart,
  onTypingStop,
  onBackToConversations,
  typingUsers,
  loading = false,
  className,
  // Infinite scroll props
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  // Edit state props
  editingMessageId,
  editingContent,
  onSaveEdit,
  onCancelEdit,
  isEditLoading,
}: MessageThreadProps) {
  logger.debug(LogCategory.API, 'MessageThread props', {typingUsers});
  const { userId } = useAuth();
  const t = useTranslations('messaging');
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Track the last message ID to detect new messages vs loaded older messages
  const [lastMessageId, setLastMessageId] = useState<string | null>(null);
  const [shouldScrollToBottom, setShouldScrollToBottom] = useState(false);

  // Get conversation info
  const conversationName = useMemo(() => {
    if (conversation?.name) {
      return conversation.name;
    }
    return t('conversation.fallbackUser', { id: conversationId.slice(0, 8) });
  }, [conversation?.name, conversationId, t]);

  const conversationSubtitle = useMemo(() => {
    if (conversation?.type === 'GROUP') {
      return t('conversation.members', { count: conversation.participants.length });
    }
    return t('conversation.directConversation');
  }, [conversation, t]);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(() => {
    if (scrollAreaRef.current) {
      // Try to find the scrollable viewport element
      const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement;
      if (viewport) {
        // Scroll within the ScrollArea viewport only
        viewport.scrollTop = viewport.scrollHeight;
      } else {
        // Fallback: try to scroll the ScrollArea itself
        scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
      }
    }
  }, []);

  // Detect new messages vs loaded older messages and handle scrolling accordingly
  useEffect(() => {
    if (messages.length === 0) {
      setLastMessageId(null);
      return;
    }

    const currentLastMessage = messages[messages.length - 1];
    const currentLastMessageId = currentLastMessage?.id;

    // If conversation changed, reset tracking and scroll to bottom
    if (!lastMessageId) {
      setLastMessageId(currentLastMessageId);
      setShouldScrollToBottom(true);
      return;
    }

    // If the last message ID changed, it means new messages were added (not older messages loaded)
    if (currentLastMessageId !== lastMessageId) {
      setLastMessageId(currentLastMessageId);
      setShouldScrollToBottom(true);
    }
    // If only messages.length changed but lastMessageId is the same,
    // it means older messages were loaded - don't scroll
  }, [messages, lastMessageId]);

  // Handle conversation change - reset tracking
  useEffect(() => {
    setLastMessageId(null);
    setShouldScrollToBottom(true);
  }, [conversationId]);

  // Perform scroll to bottom when needed
  useEffect(() => {
    if (shouldScrollToBottom && messages.length > 0) {
      const timeoutId = setTimeout(() => {
        scrollToBottom();
        setShouldScrollToBottom(false);
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [shouldScrollToBottom, messages.length, scrollToBottom]);

  // Infinite scroll: Load more messages when user scrolls to the top
  useEffect(() => {
    if (!loadMoreRef.current || !fetchNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      {
        threshold: 0.1,
        rootMargin: '20px',
      }
    );

    observer.observe(loadMoreRef.current);

    return () => {
      observer.disconnect();
    };
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  // Group messages by date for better organization
  const groupedMessages = useCallback(() => {
    const groups: { date: string; messages: typeof messages }[] = [];
    const dateMap = new Map<string, typeof messages>();

    // Group messages by date using a Map to prevent duplicates
    messages.forEach((message) => {
      const messageDate = dayjs(message.createdAt).format('YYYY-MM-DD');

      if (!dateMap.has(messageDate)) {
        dateMap.set(messageDate, []);
      }
      dateMap.get(messageDate)!.push(message);
    });

    // Convert Map to array and sort by date
    const sortedDates = Array.from(dateMap.keys()).sort();
    sortedDates.forEach((date) => {
      const messagesForDate = dateMap.get(date)!;
      if (messagesForDate.length > 0) {
        groups.push({ date, messages: messagesForDate });
      }
    });

    return groups;
  }, [messages]);

  // Handle typing indicators
  const handleTypingStart = useCallback(() => {
    onTypingStart();
  }, [onTypingStart]);

  const handleTypingStop = useCallback(() => {
    onTypingStop();
  }, [onTypingStop]);

  // Format date for group headers
  const formatDateHeader = useCallback((dateString: string) => {
    const date = dayjs(dateString);

    if (date.isToday()) {
      return t('time.today');
    } else if (date.isYesterday()) {
      return t('time.yesterday');
    } else {
      return date.format('dddd, MMMM D, YYYY');
    }
  }, [t]);

  // Render typing indicator
  const renderTypingIndicator = useCallback((users: TypingUser[]) => {
    if (users.length === 0) return null;

    return (
      <div className="flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-3">
        {/* <Avatar className="h-7 w-7 sm:h-8 sm:w-8">
          <AvatarFallback className="text-xs">
            {names[0]?.charAt(0)?.toUpperCase() || 'U'}
          </AvatarFallback>
        </Avatar> */}
        <div className="flex items-center">
          <span className='w-16 '></span>
          <div className="flex gap-1">
            <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]" />
            <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]" />
            <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 bg-muted-foreground rounded-full animate-bounce" />
          </div>
        </div>
      </div>
    );
  }, []);

  if (loading) {
    return (
      <div className={cn('flex flex-col h-[calc(100vh-4rem)] overflow-hidden', className)}>
        {/* Header skeleton */}
        <div className="flex items-center gap-3 p-3 sm:p-4 border-b border-border">
          <Skeleton className="h-8 w-8 rounded-full" />
          <div className="flex-1">
            <Skeleton className="h-4 w-32 mb-1" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-8 w-8 rounded" />
        </div>

        {/* Messages skeleton */}
        <div className="flex-1 p-3 space-y-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-start gap-2">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-3 w-20 mb-2" />
                <Skeleton className="h-16 w-3/4 rounded-2xl" />
              </div>
            </div>
          ))}
        </div>

        {/* Composer skeleton */}
        <div className="p-3 border-t border-border">
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col h-full overflow-hidden message-thread relative', className)}>
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-purple-200/30 dark:border-purple-800/20 bg-gradient-to-r from-purple-50/50 via-violet-50/30 to-indigo-50/50 dark:from-purple-900/20 dark:via-violet-900/10 dark:to-indigo-900/20 backdrop-blur-md flex-shrink-0 z-10 shadow-sm">
        {/* Back button (mobile only) */}
        <Button
          variant="ghost"
          size="sm"
          className="sm:hidden h-9 w-9 p-0 flex-shrink-0 rounded-full hover:bg-purple-100/50 dark:hover:bg-purple-900/30 hover:text-purple-600 dark:hover:text-purple-400 active:scale-95 transition-all duration-200"
          onClick={onBackToConversations}
        >
          <ArrowLeftIcon className="h-5 w-5" />
        </Button>

        {/* Conversation info */}
        <div className="relative flex-shrink-0">
          <Avatar className="h-10 w-10 ring-2 ring-white/50 dark:ring-gray-800/50 shadow-lg">
            <AvatarImage src={conversation?.imageUrl} alt={conversationName} />
            <AvatarFallback className="text-sm font-semibold bg-gradient-to-br from-purple-100 via-violet-100 to-indigo-100 dark:from-purple-900 dark:via-violet-900 dark:to-indigo-900 text-purple-700 dark:text-purple-300">
              {conversationName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          {/* Real-time presence indicator for direct conversations */}
          {conversation?.type === 'DIRECT' && (() => {
            const otherParticipant = conversation.participants.find(p => p.userId !== userId);
            return otherParticipant ? (
              <PresenceIndicator
                userId={otherParticipant.userId}
                size="md"
                className="ring-2 ring-background"
              />
            ) : null;
          })()}
        </div>

        <div className="flex-1 min-w-0">
          {conversation?.type === 'DIRECT' ? (() => {
            const otherParticipant = conversation.participants.find(p => p.userId !== userId);
            return otherParticipant?.slug ? (
              <Link href={`/profile/${otherParticipant.slug}`} className="block">
                <h2 className="font-bold text-base bg-gradient-to-r from-purple-900 via-violet-900 to-indigo-900 dark:from-purple-100 dark:via-violet-100 dark:to-indigo-100 bg-clip-text text-transparent truncate hover:opacity-70 transition-opacity cursor-pointer">
                  {conversationName}
                </h2>
              </Link>
            ) : (
              <h2 className="font-bold text-base bg-gradient-to-r from-purple-900 via-violet-900 to-indigo-900 dark:from-purple-100 dark:via-violet-100 dark:to-indigo-100 bg-clip-text text-transparent truncate">
                {conversationName}
              </h2>
            );
          })() : (
            <h2 className="font-bold text-base bg-gradient-to-r from-purple-900 via-violet-900 to-indigo-900 dark:from-purple-100 dark:via-violet-100 dark:to-indigo-100 bg-clip-text text-transparent truncate">
              {conversationName}
            </h2>
          )}
          <p className={cn(
            "text-xs truncate transition-colors",
            typingUsers.length > 0
              ? "text-purple-600 dark:text-purple-400 font-medium animate-pulse"
              : "text-gray-600 dark:text-gray-400"
          )}>
            {typingUsers.length > 0
              ? t('status.typing')
              : conversationSubtitle
            }
          </p>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea ref={scrollAreaRef} className="flex-1 min-h-0 overflow-y-auto relative">
        <div className="p-4">
          {/* Load more indicator */}
          {hasNextPage && (
            <div ref={loadMoreRef} className="flex justify-center py-4">
              {isFetchingNextPage ? (
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <div className="h-4 w-4 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin" />
                  {t('actions.loadMore')}...
                </div>
              ) : (
                <div className="text-muted-foreground text-sm">
                  {t('actions.loadMore')}
                </div>
              )}
            </div>
          )}

          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full py-16">
              <div className="text-center">
                <div className="text-muted-foreground text-sm mb-2">
                  {t('empty.noMessages')}
                </div>
                <div className="text-xs text-muted-foreground">
                  {t('empty.noMessagesDesc')}
                </div>
              </div>
            </div>
          ) : (
            groupedMessages().map((group, groupIndex) => (
              <div key={`${group.date}-${groupIndex}`}>
                {/* Date header */}
                <div className="flex justify-center py-2">
                  <div className="bg-muted px-3 py-1 rounded-full text-xs text-muted-foreground">
                    {formatDateHeader(group.date)}
                  </div>
                </div>

                {/* Messages for this date */}
                {group.messages.map((message, index) => {
                  const isOwn = message.senderId === userId;
                  const showAvatar = index === 0 || group.messages[index - 1]?.senderId !== message.senderId;

                  return (
                    <MessageItem
                      key={message.id}
                      message={message}
                      isOwn={isOwn}
                      showAvatar={showAvatar}
                      showTimestamp={false} // We show date headers instead
                      onEdit={onEditMessage}
                      onDelete={onDeleteMessage}
                      onReact={onReactToMessage}
                    />
                  );
                })}
              </div>
            ))
          )}

          {/* Typing indicator */}
          {renderTypingIndicator(typingUsers)}

          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Edit Message Dialog */}
      {editingMessageId && onSaveEdit && onCancelEdit && (
        <MessageEditDialog
          messageId={editingMessageId}
          currentContent={editingContent || ''}
          onSave={onSaveEdit}
          onCancel={onCancelEdit}
          isLoading={isEditLoading || false}
          className="flex-shrink-0"
        />
      )}

      {/* Message composer */}
      <div className="flex-shrink-0 bg-background border-t border-border/50 shadow-lg">
        <MessageComposer
          conversationId={conversationId}
          onSendMessage={onSendMessage}
          onTypingStart={handleTypingStart}
          onTypingStop={handleTypingStop}
          placeholder={t('composer.placeholder')}
        />
      </div>
    </div>
  );
}
