'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  GetNotificationsParams,
  NotificationData,
  NotificationType,
  useBulkDeleteNotifications,
  useBulkMarkAsRead,
  useMarkAllAsRead,
  useNotifications
} from '@/hooks/api/useNotificationApi';
import {
  Bell,
  Check,
  CheckCheck,
  Filter,
  Loader2,
  RefreshCw,
  Trash2
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { NotificationItem } from './NotificationItem';

interface NotificationListProps {
  className?: string;
  showFilters?: boolean;
  maxHeight?: string;
  onNotificationClick?: (notification: NotificationData) => void;
}


export function NotificationList({
  className,
  showFilters = true,
  maxHeight = "600px",
  onNotificationClick
}: NotificationListProps) {
  const t = useTranslations();

  // Helper function to get notification type label
  const getNotificationTypeLabel = (type: NotificationType): string => {
    const typeMap: Record<NotificationType, string> = {
      [NotificationType.FRIEND_REQUEST_RECEIVED]: t('notifications.types.friendRequestReceived'),
      [NotificationType.FRIEND_REQUEST_ACCEPTED]: t('notifications.types.friendRequestAccepted'),
      [NotificationType.FRIEND_REQUEST_DECLINED]: t('notifications.types.friendRequestDeclined'),
      [NotificationType.NEW_FOLLOWER]: t('notifications.types.newFollower'),
      [NotificationType.PROFILE_VIEWED]: t('notifications.types.profileViewed'),
      [NotificationType.WINK_RECEIVED]: t('notifications.types.winkReceived'),
      [NotificationType.SYSTEM_ANNOUNCEMENT]: t('notifications.types.systemAnnouncement'),
      [NotificationType.SECURITY_ALERT]: t('notifications.types.securityAlert'),
      [NotificationType.POST_LIKED]: t('notifications.types.postLiked'),
      [NotificationType.POST_COMMENTED]: t('notifications.types.postCommented'),
      [NotificationType.POST_SHARED]: t('notifications.types.postShared'),
      [NotificationType.POST_QUOTED]: t('notifications.types.postQuoted'),
      [NotificationType.COMMENT_LIKED]: t('notifications.types.commentLiked'),
      [NotificationType.USER_TAGGED]: t('notifications.types.userTagged'),
      [NotificationType.USER_MENTIONED]: t('notifications.types.userMentioned'),
      [NotificationType.POST_APPROVED]: t('notifications.types.postApproved'),
      [NotificationType.POST_REJECTED]: t('notifications.types.postRejected'),
      [NotificationType.POST_VISIBLE]: t('notifications.types.postVisible'),
      [NotificationType.BIO_PENDING_APPROVAL]: t('notifications.types.bioPending'),
      [NotificationType.BIO_APPROVED]: t('notifications.types.bioApproved'),
      [NotificationType.BIO_REJECTED]: t('notifications.types.bioRejected'),
      [NotificationType.PROFILE_REPORT_APPROVED]: t('notifications.types.reportApproved'),
      [NotificationType.PROFILE_REPORT_REJECTED]: t('notifications.types.reportRejected'),
      [NotificationType.PRIVATE_ALBUM_ACCESS_REQUESTED]: t('notifications.types.albumAccessRequested'),
      [NotificationType.PRIVATE_ALBUM_ACCESS_GRANTED]: t('notifications.types.albumAccessGranted'),
      [NotificationType.PRIVATE_ALBUM_ACCESS_REJECTED]: t('notifications.types.albumAccessRejected'),
      [NotificationType.PRIVATE_ALBUM_ACCESS_REVOKED]: t('notifications.types.albumAccessRevoked'),
      [NotificationType.ADMIN_CONVERSATION_NEW_MESSAGE]: t('notifications.types.adminReply'),
      [NotificationType.ADMIN_CONVERSATION_STATUS_CHANGED]: t('notifications.types.supportStatusChanged'),
      [NotificationType.ADMIN_CONVERSATION_CREATED]: t('notifications.types.newSupportRequest'),
      [NotificationType.IDENTITY_VERIFIED]: t('notifications.types.identityVerified'),
      [NotificationType.IDENTITY_REJECTED]: t('notifications.types.identityRejected'),
      [NotificationType.IDENTITY_REQUIRES_INPUT]: t('notifications.types.identityRequiresInput'),
      [NotificationType.IDENTITY_CANCELED]: t('notifications.types.identityCanceled'),
    };
    return typeMap[type] || type;
  };

  // State for filters and pagination
  const [filters, setFilters] = useState<GetNotificationsParams>({
    limit: 20,
    offset: 0,
  });

  // State for bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  // Query hooks
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching
  } = useNotifications({
    ...filters,
    unreadOnly: showUnreadOnly || undefined,
  });

  // Mutation hooks
  const markAllAsReadMutation = useMarkAllAsRead();
  const bulkDeleteMutation = useBulkDeleteNotifications();
  const bulkMarkAsReadMutation = useBulkMarkAsRead();

  // Computed values
  const notifications = data?.notifications || [];
  const hasMore = data?.hasMore || false;
  const unreadCount = data?.unreadCount || 0;
  const isAllSelected = selectedIds.length === notifications.length && notifications.length > 0;
  const isPartiallySelected = selectedIds.length > 0 && selectedIds.length < notifications.length;

  // Handlers
  const handleFilterChange = (key: keyof GetNotificationsParams, value: NotificationType | boolean | number | undefined) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      offset: 0, // Reset pagination when filter changes
    }));
    setSelectedIds([]); // Clear selection
  };

  const handleLoadMore = () => {
    setFilters(prev => ({
      ...prev,
      offset: (prev.offset || 0) + (prev.limit || 20),
    }));
  };

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(notifications.map(n => n.id));
    }
  };

  const handleSelectNotification = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(prevId => prevId !== id));
    }
  };

  const handleBulkMarkAsRead = () => {
    if (selectedIds.length === 0) return;

    bulkMarkAsReadMutation.mutate({
      notificationIds: selectedIds,
      isRead: true,
    }, {
      onSuccess: () => {
        setSelectedIds([]);
      }
    });
  };

  const handleBulkMarkAsUnread = () => {
    if (selectedIds.length === 0) return;

    bulkMarkAsReadMutation.mutate({
      notificationIds: selectedIds,
      isRead: false,
    }, {
      onSuccess: () => {
        setSelectedIds([]);
      }
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;

    bulkDeleteMutation.mutate(selectedIds, {
      onSuccess: () => {
        setSelectedIds([]);
      }
    });
  };

  const handleMarkAllAsRead = () => {
    markAllAsReadMutation.mutate();
  };

  const handleUnreadOnlyChange = (checked: boolean | 'indeterminate') => {
    setShowUnreadOnly(checked === true);
  };

  // Loading state
  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-purple-700 dark:text-purple-300">
            <Bell className="h-5 w-5" />
            {t('notifications.title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full bg-purple-100 dark:bg-purple-900/30" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (isError) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-purple-700 dark:text-purple-300">
            <Bell className="h-5 w-5" />
            {t('notifications.title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-4">
              {t('notifications.errors.loadFailed', { error: error?.message || 'Unknown error' })}
            </p>
            <Button onClick={() => refetch()} variant="outline" className="border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30">
              <RefreshCw className="h-4 w-4 mr-2" />
              {t('notifications.actions.tryAgain')}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-purple-700 dark:text-purple-300">
            <Bell className="h-5 w-5" />
            {t('notifications.title')}
            {unreadCount > 0 && (
              <Badge className="ml-2 bg-gradient-to-br from-purple-500 to-indigo-500 text-white shadow-md shadow-purple-500/30">
                {unreadCount}
              </Badge>
            )}
          </CardTitle>

          <div className="flex items-center gap-2">
            {isFetching && (
              <Loader2 className="h-4 w-4 animate-spin text-purple-600 dark:text-purple-400" />
            )}

            <Button
              onClick={() => refetch()}
              variant="ghost"
              size="sm"
              disabled={isFetching}
              className="text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              <Select
                value={filters.type || 'all'}
                onValueChange={(value) =>
                  handleFilterChange('type', value === 'all' ? undefined : value as NotificationType)
                }
              >
                <SelectTrigger className="w-[180px] border-purple-200 dark:border-purple-800 focus:ring-purple-500">
                  <SelectValue placeholder={t('notifications.types.allTypes')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('notifications.types.allTypes')}</SelectItem>
                  {Object.values(NotificationType).map((type) => (
                    <SelectItem key={type} value={type}>
                      {getNotificationTypeLabel(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="unread-only"
                checked={showUnreadOnly}
                onCheckedChange={handleUnreadOnlyChange}
                className="border-purple-300 dark:border-purple-700 data-[state=checked]:bg-purple-600 dark:data-[state=checked]:bg-purple-500"
              />
              <label htmlFor="unread-only" className="text-sm font-medium text-purple-700 dark:text-purple-300">
                {t('notifications.filters.unreadOnly')}
              </label>
            </div>

            <div className="ml-auto flex items-center gap-2">
              {unreadCount > 0 && (
                <Button
                  onClick={handleMarkAllAsRead}
                  variant="outline"
                  size="sm"
                  disabled={markAllAsReadMutation.isPending}
                  className="border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30"
                >
                  {markAllAsReadMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCheck className="h-4 w-4" />
                  )}
                  {t('notifications.markAllRead')}
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Bulk Actions */}
        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between bg-purple-50/50 dark:bg-purple-900/20 rounded-lg p-3 mt-4 border border-purple-200 dark:border-purple-800">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={isAllSelected}
                data-indeterminate={isPartiallySelected}
                onCheckedChange={handleSelectAll}
                className="border-purple-300 dark:border-purple-700 data-[state=checked]:bg-purple-600 dark:data-[state=checked]:bg-purple-500"
              />
              <span className="text-sm font-medium text-purple-700 dark:text-purple-300">
                {t('notifications.filters.selected', { count: selectedIds.length })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                onClick={handleBulkMarkAsRead}
                variant="outline"
                size="sm"
                disabled={bulkMarkAsReadMutation.isPending}
                className="border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50"
              >
                <Check className="h-4 w-4" />
                {t('notifications.actions.markRead')}
              </Button>

              <Button
                onClick={handleBulkMarkAsUnread}
                variant="outline"
                size="sm"
                disabled={bulkMarkAsReadMutation.isPending}
                className="border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50"
              >
                {t('notifications.actions.markAsUnread')}
              </Button>

              <Button
                onClick={handleBulkDelete}
                variant="outline"
                size="sm"
                disabled={bulkDeleteMutation.isPending}
                className="border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50"
              >
                <Trash2 className="h-4 w-4" />
                {t('notifications.actions.delete')}
              </Button>
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-0">
        <div
          style={{ maxHeight }}
          className="px-6 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
        >
          {notifications.length === 0 ? (
            <div className="text-center py-8">
              <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">{t('notifications.empty.title')}</h3>
              <p className="text-muted-foreground">
                {showUnreadOnly
                  ? t('notifications.empty.noUnread')
                  : t('notifications.empty.noNotifications')
                }
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {notifications.map((notification) => (
                <div key={notification.id} className="flex items-start gap-3 group">
                  <div className="flex items-center pt-3">
                    <Checkbox
                      checked={selectedIds.includes(notification.id)}
                      onCheckedChange={(checked) =>
                        handleSelectNotification(notification.id, checked as boolean)
                      }
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <NotificationItem
                      notification={notification}
                      onClick={onNotificationClick}
                      showActions={true}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Load More */}
          {hasMore && (
            <div className="text-center py-4">
              <Button
                onClick={handleLoadMore}
                variant="outline"
                disabled={isFetching}
              >
                {isFetching ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                {t('notifications.actions.loadMore')}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
