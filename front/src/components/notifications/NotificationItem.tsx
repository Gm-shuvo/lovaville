'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  NotificationData,
  NotificationType,
  useDeleteNotification,
  useMarkAsRead,
  useMarkAsUnread
} from '@/hooks/api/useNotificationApi';
import { useAcceptFriendRequest, useDeclineFriendRequest } from '@/hooks/api/useSocialApi';
import { cn } from '@/lib/utils';
import {
  AlertTriangle,
  Bell,
  Check,
  ExternalLink,
  Eye,
  Heart,
  Info,
  Loader2,
  MoreVertical,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  UserX
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import React, { useState } from 'react';
import { getTranslatedNotification, getNotificationTypeLabel } from '@/utils/notificationTranslations';

interface NotificationItemProps {
  notification: NotificationData;
  onClick?: (notification: NotificationData) => void;
  showActions?: boolean;
  className?: string;
}

// Helper function to format time ago with translations
const formatTimeAgo = (date: Date, t: (key: string, params?: Record<string, number>) => string) => {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return t('notifications.time.justNow');
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return t('notifications.time.minutesAgo', { count: diffInMinutes });
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return t('notifications.time.hoursAgo', { count: diffInHours });
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return t('notifications.time.daysAgo', { count: diffInDays });
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return t('notifications.time.weeksAgo', { count: diffInWeeks });
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return t('notifications.time.monthsAgo', { count: diffInMonths });
  }

  const diffInYears = Math.floor(diffInDays / 365);
  return t('notifications.time.yearsAgo', { count: diffInYears });
};

// Icon mapping for different notification types
const getNotificationIcon = (type: NotificationType) => {
  switch (type) {
    case NotificationType.FRIEND_REQUEST_RECEIVED:
      return UserPlus;
    case NotificationType.FRIEND_REQUEST_ACCEPTED:
      return UserCheck;
    case NotificationType.FRIEND_REQUEST_DECLINED:
      return UserX;
    case NotificationType.NEW_FOLLOWER:
      return User;
    case NotificationType.PROFILE_VIEWED:
      return Eye;
    case NotificationType.WINK_RECEIVED:
      return Heart;
    case NotificationType.SECURITY_ALERT:
      return AlertTriangle;
    case NotificationType.SYSTEM_ANNOUNCEMENT:
      return Info;
    default:
      return Bell;
  }
};

// Color mapping for different notification types
const getNotificationColor = (type: NotificationType) => {
  switch (type) {
    case NotificationType.FRIEND_REQUEST_RECEIVED:
      return 'text-info';
    case NotificationType.FRIEND_REQUEST_ACCEPTED:
      return 'text-success';
    case NotificationType.FRIEND_REQUEST_DECLINED:
      return 'text-error';
    case NotificationType.NEW_FOLLOWER:
      return 'text-primary';
    case NotificationType.PROFILE_VIEWED:
      return 'text-warning';
    case NotificationType.WINK_RECEIVED:
      return 'text-pink-500';
    case NotificationType.SECURITY_ALERT:
      return 'text-error';
    case NotificationType.SYSTEM_ANNOUNCEMENT:
      return 'text-info';
    default:
      return 'text-muted-foreground';
  }
};

// Badge variant mapping for notification types
const getBadgeVariant = (type: NotificationType) => {
  switch (type) {
    case NotificationType.FRIEND_REQUEST_RECEIVED:
      return 'default';
    case NotificationType.FRIEND_REQUEST_ACCEPTED:
      return 'secondary';
    case NotificationType.FRIEND_REQUEST_DECLINED:
      return 'outline';
    case NotificationType.NEW_FOLLOWER:
      return 'secondary';
    case NotificationType.PROFILE_VIEWED:
      return 'outline';
    case NotificationType.WINK_RECEIVED:
      return 'secondary';
    case NotificationType.SECURITY_ALERT:
      return 'destructive';
    case NotificationType.SYSTEM_ANNOUNCEMENT:
      return 'secondary';
    default:
      return 'outline';
  }
};

export function NotificationItem({
  notification,
  onClick,
  showActions = false,
  className
}: NotificationItemProps) {
  const t = useTranslations();

  // Mutation hooks
  const markAsReadMutation = useMarkAsRead();
  const markAsUnreadMutation = useMarkAsUnread();
  const deleteMutation = useDeleteNotification();

  // Social API hooks for friend requests
  const acceptFriendRequest = useAcceptFriendRequest();
  const declineFriendRequest = useDeclineFriendRequest();

  // Local state for handling friend request actions
  const [isProcessingFriendRequest, setIsProcessingFriendRequest] = useState(false);

  const Icon = getNotificationIcon(notification.type);
  const iconColor = getNotificationColor(notification.type);
  const badgeVariant = getBadgeVariant(notification.type);

  const { title, message } = getTranslatedNotification(notification, t);
  const typeLabel = getNotificationTypeLabel(notification.type, t);

  // Handlers
  const handleClick = () => {
    // Mark as read when clicked (if it's unread)
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id);
    }

    onClick?.(notification);
  };

  const handleMarkAsRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    markAsReadMutation.mutate(notification.id);
  };

  const handleMarkAsUnread = (e: React.MouseEvent) => {
    e.stopPropagation();
    markAsUnreadMutation.mutate(notification.id);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteMutation.mutate(notification.id);
  };

  // Friend request handlers
  const handleAcceptFriendRequest = async (e: React.MouseEvent) => {
    e.stopPropagation();

    const notificationData = notification.data as Record<string, unknown> | undefined;
    const requestId = notificationData?.requestId as string;

    if (!requestId) {
      console.error('No requestId found in notification data');
      return;
    }

    try {
      setIsProcessingFriendRequest(true);
      await acceptFriendRequest.mutateAsync({ requestId });

      // Mark notification as read after successful processing
      markAsReadMutation.mutate(notification.id);
    } catch (error) {
      console.error('Failed to accept friend request:', error);
    } finally {
      setIsProcessingFriendRequest(false);
    }
  };

  const handleDeclineFriendRequest = async (e: React.MouseEvent) => {
    e.stopPropagation();

    const notificationData = notification.data as Record<string, unknown> | undefined;
    const requestId = notificationData?.requestId as string;

    if (!requestId) {
      console.error('No requestId found in notification data');
      return;
    }

    try {
      setIsProcessingFriendRequest(true);
      await declineFriendRequest.mutateAsync({ requestId });

      // Mark notification as read after successful processing
      markAsReadMutation.mutate(notification.id);
    } catch (error) {
      console.error('Failed to decline friend request:', error);
    } finally {
      setIsProcessingFriendRequest(false);
    }
  };

  // Get source user avatar if available - safely access dynamic notification data
  const notificationData = notification.data as Record<string, unknown> | undefined;

  // Get navigation link based on notification type
  const getNavigationLink = (): string | null => {
    switch (notification.type) {
      case NotificationType.FRIEND_REQUEST_RECEIVED:
        return '/friends';
      case NotificationType.FRIEND_REQUEST_ACCEPTED:
      case NotificationType.FRIEND_REQUEST_DECLINED:
        return '/friends';
      case NotificationType.NEW_FOLLOWER:
        return '/friends';
      case NotificationType.PROFILE_VIEWED:
        return '/profile';
      case NotificationType.WINK_RECEIVED:
        return notificationData?.senderSlug ? `/profile/${notificationData.senderSlug}` : null;
      case NotificationType.SYSTEM_ANNOUNCEMENT:
        return '/announcements';
      case NotificationType.SECURITY_ALERT:
        return '/security';
      default:
        return null;
    }
  };

  const navigationLink = getNavigationLink();
  const sourceUser = notificationData?.sourceUser as Record<string, unknown> | undefined;
  const sourceUserAvatar = sourceUser?.avatar;
  const sourceUserName = sourceUser?.name ||
                          sourceUser?.email ||
                          notificationData?.senderName ||
                          notificationData?.followerName ||
                          notificationData?.accepterName ||
                          notificationData?.declinerName;

  return (
    <div
      className={cn(
        'flex items-start gap-3 p-3 sm:p-4 transition-all cursor-pointer',
        !notification.isRead && 'bg-gradient-to-r from-purple-50/80 to-indigo-50/80 dark:from-purple-900/20 dark:to-indigo-900/20 border-l-4 border-l-purple-500',
        className
      )}
      onClick={handleClick}
    >
      {/* Notification Icon/Avatar */}
      <div className="flex-shrink-0">
        {sourceUserAvatar && typeof sourceUserAvatar === 'string' ? (
          <Avatar className="h-9 w-9 sm:h-10 sm:w-10 ring-2 ring-purple-200 dark:ring-purple-800">
            <AvatarImage src={sourceUserAvatar} alt={typeof sourceUserName === 'string' ? sourceUserName : ''} />
            <AvatarFallback className="bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900 dark:to-indigo-900 text-purple-700 dark:text-purple-300 font-semibold">
              {typeof sourceUserName === 'string' ? sourceUserName.charAt(0).toUpperCase() : 'U'}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className={cn(
            'h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/50 dark:to-indigo-900/50 flex items-center justify-center ring-2 ring-purple-200/50 dark:ring-purple-800/50',
            iconColor
          )}>
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            {/* Title */}
            <h4 className={cn(
              'font-semibold text-sm sm:text-base leading-5',
              !notification.isRead && 'text-gray-900 dark:text-gray-100',
              notification.isRead && 'text-gray-600 dark:text-gray-400'
            )}>
              {title}
            </h4>

            {/* Message */}
            <p className={cn(
              'text-xs sm:text-sm mt-1 leading-5',
              !notification.isRead && 'text-gray-700 dark:text-gray-300',
              notification.isRead && 'text-gray-500 dark:text-gray-500'
            )}>
              {message}
            </p>

            {/* Metadata */}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge
                variant={badgeVariant}
                className={cn(
                  "text-[10px] sm:text-xs font-medium",
                  notification.type === NotificationType.FRIEND_REQUEST_RECEIVED && "bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 border-purple-300 dark:border-purple-700",
                  notification.type === NotificationType.SECURITY_ALERT && "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300 border-red-300 dark:border-red-700"
                )}
              >
                {typeLabel}
              </Badge>

              <span className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium">
                {formatTimeAgo(new Date(notification.createdAt), t)}
              </span>

              {!notification.isRead && (
                <div className="h-2 w-2 bg-purple-500 rounded-full shadow-lg shadow-purple-500/50 animate-pulse" />
              )}
            </div>
          </div>

          {/* Actions */}
          {showActions && (
            <div className="flex items-start gap-1 flex-shrink-0 pt-0.5">
              {!notification.isRead && (
                <Button
                  onClick={handleMarkAsRead}
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50"
                  disabled={markAsReadMutation.isPending}
                  title={t('notifications.actions.markAsRead')}
                >
                  {markAsReadMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                </Button>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                    title={t('notifications.actions.moreOptions')}
                  >
                    <MoreVertical className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {notification.isRead ? (
                    <DropdownMenuItem
                      onClick={handleMarkAsUnread}
                      disabled={markAsUnreadMutation.isPending}
                      className="text-purple-700 dark:text-purple-300 focus:text-purple-900 dark:focus:text-purple-100"
                    >
                      {markAsUnreadMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Bell className="h-4 w-4 mr-2" />
                      )}
                      {t('notifications.actions.markAsUnread')}
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      onClick={handleMarkAsRead}
                      disabled={markAsReadMutation.isPending}
                      className="text-purple-700 dark:text-purple-300 focus:text-purple-900 dark:focus:text-purple-100"
                    >
                      {markAsReadMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4 mr-2" />
                      )}
                      {t('notifications.actions.markAsRead')}
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuItem
                    onClick={handleDelete}
                    disabled={deleteMutation.isPending}
                    className="text-red-600 dark:text-red-400 focus:text-red-700 dark:focus:text-red-300 focus:bg-red-50 dark:focus:bg-red-950/30"
                  >
                    {deleteMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4 mr-2" />
                    )}
                    {t('notifications.actions.delete')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>

        {/* Additional Action Data (for friend requests, etc.) */}
        {(notification.data?.actionRequired || navigationLink) && (
          <div className="mt-3 flex gap-2 flex-wrap">
            {/* Friend Request Actions */}
            {notification.type === NotificationType.FRIEND_REQUEST_RECEIVED && !notification.isRead && (
              <>
                <Button
                  size="sm"
                  onClick={handleAcceptFriendRequest}
                  disabled={isProcessingFriendRequest || acceptFriendRequest.isPending}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-md shadow-purple-500/30 transition-all h-8 text-xs"
                >
                  {isProcessingFriendRequest || acceptFriendRequest.isPending ? (
                    <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 mr-1.5 animate-spin" />
                  ) : (
                    <UserCheck className="h-3 w-3 sm:h-4 sm:w-4 mr-1.5" />
                  )}
                  {t('notifications.actions.accept')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDeclineFriendRequest}
                  disabled={isProcessingFriendRequest || declineFriendRequest.isPending}
                  className="border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all h-8 text-xs"
                >
                  {isProcessingFriendRequest || declineFriendRequest.isPending ? (
                    <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 mr-1.5 animate-spin" />
                  ) : (
                    <UserX className="h-3 w-3 sm:h-4 sm:w-4 mr-1.5" />
                  )}
                  {t('notifications.actions.decline')}
                </Button>
              </>
            )}

            {/* Navigation Link for all notification types */}
            {navigationLink && (
              <Button
                asChild
                size="sm"
                variant={notification.type === NotificationType.FRIEND_REQUEST_RECEIVED && !notification.isRead ? "ghost" : "outline"}
                onClick={(e) => e.stopPropagation()}
                className="border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all h-8 text-xs"
              >
                <Link href={navigationLink}>
                  <ExternalLink className="h-3 w-3 sm:h-4 sm:w-4 mr-1.5" />
                  {getNavigationText(notification.type, t)}
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Helper function to get navigation text based on notification type
function getNavigationText(type: NotificationType | undefined, t: (key: string) => string): string {
  if (!type) return t('notifications.actions.view');

  switch (type) {
    case NotificationType.FRIEND_REQUEST_RECEIVED:
      return t('notifications.navigation.viewRequests');
    case NotificationType.FRIEND_REQUEST_ACCEPTED:
    case NotificationType.FRIEND_REQUEST_DECLINED:
      return t('notifications.navigation.viewLovarinos');
    case NotificationType.NEW_FOLLOWER:
      return t('notifications.navigation.viewFollowers');
    case NotificationType.PROFILE_VIEWED:
      return t('notifications.navigation.viewProfile');
    case NotificationType.WINK_RECEIVED:
      return t('notifications.navigation.viewProfile');
    case NotificationType.SYSTEM_ANNOUNCEMENT:
      return t('notifications.navigation.viewAnnouncements');
    case NotificationType.SECURITY_ALERT:
      return t('notifications.navigation.securitySettings');
    default:
      return t('notifications.actions.view');
  }
}
