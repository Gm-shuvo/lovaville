'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { useConversations } from '@/hooks/api/useMessagingApi';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import type { ConversationWithLastMessage } from '@/types/messaging';
import { ConversationTypeDto } from '@app/common/client';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import isYesterday from 'dayjs/plugin/isYesterday';
import { MessageCircle, Users } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useMemo } from 'react';
import { PresenceIndicator } from './PresenceIndicator';
import { useTranslations } from 'next-intl';

// Initialize dayjs plugins
dayjs.extend(isToday);
dayjs.extend(isYesterday);

interface MessagingDropdownProps {
  className?: string;
}

/**
 * Header messaging dropdown component
 * Shows recent conversations with quick access to messages page
 */
export function MessagingDropdown({ className }: MessagingDropdownProps) {
  const t = useTranslations('messaging');
  const { userId } = useAuth();
  const {
    data: conversationsData,
    isLoading: conversationsLoading,
  } = useConversations({ limit: 10 }); // Show max 10 recent conversations (within 1-50 range)

  // Process conversations data
  const conversations: ConversationWithLastMessage[] = useMemo(() => {
    console.log(`[DEBUG] MessagingDropdown: Processing conversations data:`, conversationsData);
    const processed = (conversationsData?.conversations || []).map(conv => ({
      ...conv,
      unreadCount: conv.unreadCount || 0,
    }));
    console.log(`[DEBUG] MessagingDropdown: Processed ${processed.length} conversations:`, processed.map(c => ({
      id: c.id,
      name: c.name,
      lastMessage: c.lastMessage?.content || 'null',
      unreadCount: c.unreadCount
    })));
    return processed;
  }, [conversationsData]);

  // Calculate total unread count
  const totalUnreadCount = useMemo(() => {
    return conversations.reduce((total, conv) => total + conv.unreadCount, 0);
  }, [conversations]);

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
        name: otherParticipant ? `User ${otherParticipant.userId.slice(0, 8)}...` : t('conversation.directMessage'),
        avatar: undefined,
        subtitle: t('conversation.directConversation'),
      };
    }
  }, [userId, t]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("relative h-9 w-9 p-0 transition-all hover:bg-purple-50 dark:hover:bg-purple-900/30", className)}
        >
          <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5 text-purple-700 dark:text-purple-300" />
          {totalUnreadCount > 0 && (
            <Badge
              className="absolute -top-1 -right-1 h-4 sm:h-5 min-w-[16px] sm:min-w-[20px] px-1 text-[10px] sm:text-xs font-bold bg-gradient-to-br from-purple-500 to-indigo-500 text-white border-2 border-white dark:border-gray-900 shadow-lg shadow-purple-500/30 animate-pulse"
            >
              {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
            </Badge>
          )}
          <span className="sr-only">{t('header.title')}</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-[calc(100vw-2rem)] sm:w-80 p-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-2xl shadow-purple-500/10 rounded-2xl overflow-hidden"
        sideOffset={8}
      >
        {/* Header with gradient background */}
        <div className="bg-gradient-to-br from-purple-500 via-violet-500 to-indigo-500 p-4 flex items-center justify-between">
          <h3 className="font-bold text-base sm:text-lg text-white flex items-center gap-2">
            <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5" />
            {t('header.title')}
          </h3>
          <Link href="/messages">
            <Button variant="ghost" size="sm" className="h-7 px-3 text-xs text-white hover:bg-white/20 transition-all">
              {t('header.viewAll')}
            </Button>
          </Link>
        </div>

        {/* Conversations List */}
        <ScrollArea className="max-h-[60vh] sm:max-h-96 scrollbar-thin scrollbar-thumb-purple-300 dark:scrollbar-thumb-purple-700 scrollbar-track-transparent">
          {conversationsLoading ? (
            // Loading state
            <div className="p-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3 p-3 mb-1">
                  <Skeleton className="h-10 w-10 rounded-full bg-purple-200 dark:bg-purple-800" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-3/4 mb-2 bg-purple-100 dark:bg-purple-900" />
                    <Skeleton className="h-3 w-1/2 bg-purple-100 dark:bg-purple-900" />
                  </div>
                  <Skeleton className="h-3 w-8 bg-purple-100 dark:bg-purple-900" />
                </div>
              ))}
            </div>
          ) : conversations.length === 0 ? (
            // Empty state
            <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
              <div className="p-4 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-full mb-3">
                <MessageCircle className="h-10 w-10 text-purple-500 dark:text-purple-400" />
              </div>
              <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">{t('empty.noConversations')}</h4>
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">
                {t('empty.startMessagingDesc')}
              </p>
              <Link href="/messages">
                <Button size="sm" className="h-8 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-md shadow-purple-500/30">
                  {t('empty.startMessaging')}
                </Button>
              </Link>
            </div>
          ) : (
            // Conversations list
            <div className="py-1 divide-y divide-purple-100 dark:divide-purple-900/30">
              {conversations.map((conversation) => {
                const info = getConversationInfo(conversation);

                return (
                  <Link
                    key={conversation.id}
                    href={`/messages?conversation=${conversation.id}`}
                    className="block"
                  >
                    <div className="flex items-center gap-3 p-3 hover:bg-purple-50/50 dark:hover:bg-purple-900/20 transition-colors">
                      {/* Avatar */}
                      <div className="relative shrink-0">
                        <Avatar className="h-10 w-10 ring-2 ring-purple-200 dark:ring-purple-800">
                          <AvatarImage src={info.avatar} alt={info.name} />
                          <AvatarFallback className="text-sm bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900 dark:to-indigo-900 text-purple-700 dark:text-purple-300 font-semibold">
                            {conversation.type === ConversationTypeDto.GROUP ? (
                              <Users className="h-5 w-5" />
                            ) : (
                              info.name.charAt(0).toUpperCase()
                            )}
                          </AvatarFallback>
                        </Avatar>

                        {/* Real-time presence indicator for direct conversations */}
                        {conversation.type === ConversationTypeDto.DIRECT && (() => {
                          const otherParticipant = conversation.participants.find(p => p.userId !== userId);
                          return otherParticipant ? (
                            <PresenceIndicator userId={otherParticipant.userId} size="md" />
                          ) : null;
                        })()}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">
                            {info.name}
                          </h4>

                          {/* Timestamp */}
                          {conversation.lastMessage && (
                            <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">
                              {formatLastMessageTime(conversation.lastMessage.createdAt)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between">
                          <p className="text-xs text-gray-600 dark:text-gray-400 truncate flex-1">
                            {conversation.lastMessage?.content || t('empty.noLastMessage')}
                          </p>

                          {/* Unread badge */}
                          {conversation.unreadCount > 0 && (
                            <Badge
                              className="ml-2 h-5 min-w-[20px] px-1 text-xs bg-gradient-to-br from-purple-500 to-indigo-500 text-white shadow-md shadow-purple-500/30"
                            >
                              {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        {conversations.length > 0 && (
          <div className="border-t border-purple-200/50 dark:border-purple-800/50 bg-purple-50/30 dark:bg-purple-950/30 p-2">
            <Link href="/messages" className="block">
              <Button variant="ghost" className="w-full justify-center text-sm h-9 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 transition-all font-medium">
                {t('header.viewAllConversations')}
              </Button>
            </Link>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
