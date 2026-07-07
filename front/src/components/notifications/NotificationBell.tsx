'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    NotificationData,
    useMarkAllAsRead,
    useNotifications,
    useUnreadCount
} from '@/hooks/api/useNotificationApi';
import { Link, useRouter } from '@/i18n/routing';
import { useSocket } from '@/hooks/useSocket';
import { cn } from '@/lib/utils';
import {
    Bell,
    CheckCheck,
    ExternalLink
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getTranslatedNotification } from '@/utils/notificationTranslations';
import { NotificationItem } from './NotificationItem';

interface NotificationBellProps {
  className?: string;
  variant?: 'default' | 'ghost' | 'outline';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showPopover?: boolean;
  maxNotifications?: number;
  onNotificationClick?: (notification: NotificationData) => void;
}

export function NotificationBell({
  className,
  variant = 'ghost',
  size = 'icon',
  showPopover = true,
  maxNotifications = 5,
  onNotificationClick
}: NotificationBellProps) {
  const t = useTranslations();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  // Socket integration for real-time updates
  const { notifications: socketNotifications, status: socketStatus, requestUnreadCount } = useSocket();

  // Queries
  const { data: unreadCountData, refetch: refetchUnreadCount } = useUnreadCount();
  const { data: notificationsData, isLoading, refetch: refetchNotifications } = useNotifications({
    limit: maxNotifications,
    unreadOnly: false,
  });

  // Mutations
  const markAllAsReadMutation = useMarkAllAsRead();

  const unreadCount = unreadCountData?.count || 0;
  const notifications = notificationsData?.notifications || [];

  // Request unread count when socket connects
  useEffect(() => {
    if (socketStatus.connected) {
      requestUnreadCount();
    }
  }, [socketStatus.connected, requestUnreadCount]);

  // Handle real-time notification updates
  useEffect(() => {
    if (socketNotifications.latestNotification) {
      const notification = socketNotifications.latestNotification;
      if (!notification.isRead) {
        const { title, message } = getTranslatedNotification(notification, t);
        toast.info(title, {
          description: message,
          duration: 5000,
        });
      }

      refetchNotifications();
    }
  }, [socketNotifications.latestNotification, refetchNotifications, onNotificationClick, t]);

  // Handle socket unread count updates
  useEffect(() => {
    if (socketNotifications.lastUpdate) {
      // Refetch unread count to sync with socket data
      refetchUnreadCount();
    }
  }, [socketNotifications.lastUpdate, refetchUnreadCount]);

  // Handlers
  const handleNotificationClick = (notification: NotificationData) => {
    setIsOpen(false);
    onNotificationClick?.(notification);
  };

  const handleMarkAllAsRead = () => {
    markAllAsReadMutation.mutate();
  };

  const handleViewAll = () => {
    setIsOpen(false);
    router.push('/notifications');
  };

  if (!showPopover) {
    return (
      <Button
        variant={variant}
        size={size}
        className={cn('relative', className)}
        asChild
      >
        <Link href="/notifications">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs animate-pulse"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Link>
      </Button>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={cn('relative transition-all hover:bg-purple-50 dark:hover:bg-purple-900/30', className)}
        >
          <Bell className="h-4 w-4 sm:h-5 sm:w-5 text-purple-700 dark:text-purple-300" />
          {unreadCount > 0 && (
            <Badge
              className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 h-4 w-4 sm:h-5 sm:w-5 p-0 flex items-center justify-center text-[10px] sm:text-xs font-bold bg-gradient-to-br from-purple-500 to-indigo-500 text-white border-2 border-white dark:border-gray-900 shadow-lg shadow-purple-500/30 animate-pulse"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[calc(100vw-2rem)] sm:w-96 p-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-2xl shadow-purple-500/10 rounded-2xl overflow-hidden"
        align="end"
        sideOffset={8}
      >
        {/* Header with gradient background */}
        <div className="bg-gradient-to-br from-purple-500 via-violet-500 to-indigo-500 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-base sm:text-lg text-white flex items-center gap-2">
              <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
              {t('notifications.title')}
            </h3>
            {socketStatus.connected && (
              <div className="flex items-center gap-1.5 text-xs bg-white/20 backdrop-blur-sm px-2 py-1 rounded-full">
                <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse shadow-lg shadow-green-400/50" />
                <span className="text-white font-medium">{t('notifications.live')}</span>
              </div>
            )}
          </div>

          {unreadCount > 0 && (
            <div className="flex items-center gap-2">
              <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-sm text-xs">
                {unreadCount} {unreadCount === 1 ? t('notifications.unread.singular') : t('notifications.unread.plural')}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllAsRead}
                disabled={markAllAsReadMutation.isPending}
                className="h-7 px-3 text-xs text-white hover:bg-white/20 transition-all ml-auto"
              >
                <CheckCheck className="h-3 w-3 mr-1.5" />
                {t('notifications.markAllRead')}
              </Button>
            </div>
          )}
        </div>

        {/* Notifications List */}
        <div className="max-h-[60vh] sm:max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-purple-300 dark:scrollbar-thumb-purple-700 scrollbar-track-transparent">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="w-8 h-8 border-3 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm text-purple-600 dark:text-purple-400 font-medium">{t('notifications.loading')}</span>
              </div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center">
              <div className="flex flex-col items-center space-y-3">
                <div className="p-4 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-full">
                  <Bell className="h-8 w-8 text-purple-500 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-1">
                    {t('notifications.empty.title')}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {t('notifications.empty.noNotifications')}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-purple-100 dark:divide-purple-900/30">
              {notifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onClick={handleNotificationClick}
                  showActions={false}
                  className="hover:bg-purple-50/50 dark:hover:bg-purple-900/20 border-0 rounded-none transition-colors"
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-purple-200/50 dark:border-purple-800/50 bg-purple-50/30 dark:bg-purple-950/30 p-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleViewAll}
            className="w-full justify-center h-9 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 transition-all font-medium"
          >
            <ExternalLink className="h-3.5 w-3.5 mr-2" />
            {t('notifications.viewAll')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
