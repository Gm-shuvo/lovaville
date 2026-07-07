'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import type { ConversationListProps, ConversationWithLastMessage } from '@/types/messaging';
import { ConversationTypeDto } from '@app/common/client';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import isYesterday from 'dayjs/plugin/isYesterday';
import {
    MessageSquarePlusIcon,
    SearchIcon,
    UsersIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { PresenceIndicator } from './PresenceIndicator';

// Initialize dayjs plugins
dayjs.extend(isToday);
dayjs.extend(isYesterday);

/**
 * Conversation list component
 * Mobile-first design with search and filtering
 */
export function ConversationList({
  conversations,
  selectedConversationId,
  onConversationSelect,
  onNewConversation,
  loading = false,
  className,
}: ConversationListProps) {
  const { userId } = useAuth();
  const t = useTranslations('messaging');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter conversations based on search query
  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;

    const query = searchQuery.toLowerCase();
    return conversations.filter((conversation) => {
      // Search in conversation name (for groups)
      if (conversation.name?.toLowerCase().includes(query)) {
        return true;
      }

      // Search in last message content
      if (conversation.lastMessage?.content?.toLowerCase().includes(query)) {
        return true;
      }

      // Search in participant names (would need participant data)
      // TODO: Implement participant name search when participant data is available

      return false;
    });
  }, [conversations, searchQuery]);

  // Format last message timestamp
  const formatLastMessageTime = useCallback((date: string | Date) => {
    const messageDate = dayjs(date);

    if (messageDate.isToday()) {
      return messageDate.format('HH:mm');
    } else if (messageDate.isYesterday()) {
      return t('time.yesterday');
    } else {
      return messageDate.format('MMM D');
    }
  }, [t]);

  // Get conversation display info
  const getConversationInfo = useCallback((conversation: ConversationWithLastMessage) => {
    if (conversation.type === ConversationTypeDto.GROUP) {
      return {
        name: conversation.name || t('conversation.unnamedGroup'),
        avatar: conversation.imageUrl,
        subtitle: t('conversation.members', { count: conversation.participants.length }),
      };
    } else {
      // For direct conversations, use the conversation name populated by backend
      // If no name is available, fall back to participant info
      if (conversation.name) {
        return {
          name: conversation.name,
          avatar: conversation.imageUrl,
          subtitle: t('conversation.directConversation'),
        };
      }

      // Fallback: Find the other participant (not the current user)
      const otherParticipant = conversation.participants.find(p => p.userId !== userId);
      return {
        name: otherParticipant ? t('conversation.fallbackUser', { id: otherParticipant.userId.slice(0, 8) }) : t('conversation.directConversation'),
        avatar: undefined,
        subtitle: t('conversation.directConversation'),
      };
    }
  }, [userId, t]);

  // Handle conversation click
  const handleConversationClick = useCallback((conversationId: string) => {
    onConversationSelect(conversationId);
  }, [onConversationSelect]);

  if (loading) {
    return (
      <div className={cn('flex flex-col h-[calc(100vh-4rem)] overflow-hidden', className)}>
        {/* Header skeleton */}
        <div className="p-3 sm:p-4 border-b border-border">
          <Skeleton className="h-10 w-full mb-3" />
          <Skeleton className="h-9 w-full" />
        </div>

        {/* Conversation list skeleton */}
        <div className="flex-1 p-2">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 p-3 mb-2">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col h-full overflow-hidden', className)}>
      {/* Header */}
      <div className="p-4 border-b border-purple-200/30 dark:border-purple-800/20 bg-gradient-to-r from-purple-50/50 via-violet-50/30 to-indigo-50/50 dark:from-purple-900/20 dark:via-violet-900/10 dark:to-indigo-900/20 backdrop-blur-md flex-shrink-0">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold bg-gradient-to-r from-purple-900 via-violet-900 to-indigo-900 dark:from-purple-100 dark:via-violet-100 dark:to-indigo-100 bg-clip-text text-transparent tracking-tight">{t('header.title')}</h2>
          <Button
            onClick={onNewConversation}
            size="sm"
            variant="ghost"
            className="h-9 w-9 p-0 flex-shrink-0 rounded-full hover:bg-purple-100/50 dark:hover:bg-purple-900/30 hover:text-purple-600 dark:hover:text-purple-400 transition-all duration-200"
          >
            <MessageSquarePlusIcon className="h-5 w-5" />
            <span className="sr-only">{t('header.newConversation')}</span>
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-600/60 dark:text-purple-400/60" />
          <Input
            placeholder={t('search.placeholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-11 text-sm bg-white/60 dark:bg-gray-800/60 border-purple-200/30 dark:border-purple-800/30 focus:border-purple-500 dark:focus:border-purple-400 focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-800/50 rounded-xl transition-all duration-200"
          />
        </div>
      </div>

      {/* Conversation list */}
      <ScrollArea className="flex-1 min-h-0 overflow-y-auto">
        <div className="p-2">
          {filteredConversations.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-muted-foreground text-sm">
                {searchQuery ? t('empty.noConversationsSearch') : t('empty.noConversations')}
              </div>
              {!searchQuery && (
                <Button
                  onClick={onNewConversation}
                  variant="outline"
                  size="sm"
                  className="mt-3"
                >
                  <MessageSquarePlusIcon className="h-4 w-4 mr-2" />
                  {t('empty.startConversation')}
                </Button>
              )}
            </div>
          ) : (
            filteredConversations.map((conversation) => {
              const info = getConversationInfo(conversation);
              const isSelected = conversation.id === selectedConversationId;

              return (
                  <button
                    key={conversation.id}
                    onClick={() => handleConversationClick(conversation.id)}
                    className={cn(
                      'w-full flex items-center gap-3 p-3 rounded-xl text-left group',
                      'hover:bg-white/60 dark:hover:bg-gray-800/60 active:scale-[0.98] transition-all duration-200',
                      'focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/30',
                      'touch-manipulation min-h-[76px]',
                      'backdrop-blur-sm',
                      isSelected && 'bg-gradient-to-r from-purple-100/70 via-violet-100/60 to-indigo-100/70 dark:from-purple-900/40 dark:via-violet-900/30 dark:to-indigo-900/40 hover:from-purple-100/90 hover:via-violet-100/80 hover:to-indigo-100/90 dark:hover:from-purple-900/50 dark:hover:via-violet-900/40 dark:hover:to-indigo-900/50 border border-purple-200/50 dark:border-purple-700/50 shadow-sm'
                    )}
                  >
                  {/* Avatar */}
                  <div className="relative shrink-0">
                    <Avatar className="h-12 w-12 ring-2 ring-background shadow-sm">
                      <AvatarImage src={info.avatar} alt={info.name} />
                      <AvatarFallback className="text-sm font-semibold bg-gradient-to-br from-primary/20 to-primary/5">
                        {conversation.type === ConversationTypeDto.GROUP ? (
                          <UsersIcon className="h-5 w-5" />
                        ) : (
                          info.name.charAt(0).toUpperCase()
                        )}
                      </AvatarFallback>
                    </Avatar>

                    {/* Real-time presence indicator */}
                    {conversation.type === ConversationTypeDto.DIRECT && (() => {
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

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-sm text-foreground truncate group-hover:text-primary transition-colors">
                        {info.name}
                      </h3>

                      {/* Timestamp and unread badge */}
                      <div className="flex items-center gap-2 shrink-0">
                        {conversation.lastMessage && (
                          <span className="text-xs text-muted-foreground font-medium">
                            {formatLastMessageTime(conversation.lastMessage.createdAt)}
                          </span>
                        )}

                        {conversation.unreadCount > 0 && (
                          <Badge
                            variant="default"
                            className="h-5 min-w-[20px] px-1.5 text-xs bg-primary text-primary-foreground font-semibold shadow-sm"
                          >
                            {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <p className={cn(
                        "text-sm text-muted-foreground truncate flex-1",
                        conversation.unreadCount > 0 && "font-medium text-foreground/80"
                      )}>
                        {conversation.lastMessage?.content || info.subtitle}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
