'use client';

import { NotificationType, notificationKeys } from '@/hooks/api/useNotificationApi';
import { NOTIFICATION_EVENT_PATTERNS } from '@app/microservices';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import {
    BaseSocketContext,
    NotificationActions,
    NotificationState,
    NotificationUpdateEvent,
    UnreadCountUpdateEvent
} from './types';

/**
 * Socket Notifications Hook
 *
 * Handles all notification-related socket functionality including:
 * - Real-time notification delivery
 * - Unread count updates
 * - Notification read status changes
 * - React Query cache invalidation
 * - Bulk notification handling
 */
export function useSocketNotifications(
  socketContext: BaseSocketContext
): NotificationState & NotificationActions {
  const { socket, emit, on, off } = socketContext;
  const queryClient = useQueryClient();

  const [notifications, setNotifications] = useState<NotificationState>({
    latestNotification: null,
    lastUpdate: null,
  });

  // ============================================================================
  // NOTIFICATION ACTION METHODS
  // ============================================================================

  const requestUnreadCount = useCallback(() => {
    emit(NOTIFICATION_EVENT_PATTERNS.REQUEST_UNREAD_COUNT);
  }, [emit]);

  const markNotificationRead = useCallback((notificationId: string) => {
    emit(NOTIFICATION_EVENT_PATTERNS.MARK_NOTIFICATION_READ, { notificationId });
  }, [emit]);

  // ============================================================================
  // SOCKET EVENT LISTENERS
  // ============================================================================

  useEffect(() => {
    if (!socket) return;

    // ============================================================================
    // NOTIFICATION EVENT HANDLERS
    // ============================================================================

    const handleNewNotification = (data: NotificationUpdateEvent) => {
      console.log('🔔 New notification:', data);
      setNotifications(prev => ({
        ...prev,
        latestNotification: data.notification,
        lastUpdate: new Date(),
      }));

      // Invalidate notification queries to refresh the list
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });

      // Invalidate social queries based on notification type
      const notificationType = data.notification.type;
      const notificationData = data.notification.data;

      // Friend and relationship notifications
      if (notificationType === NotificationType.FRIEND_REQUEST_RECEIVED ||
          notificationType === NotificationType.FRIEND_REQUEST_ACCEPTED ||
          notificationType === NotificationType.FRIEND_REQUEST_DECLINED) {
        // Invalidate friend requests and relationships
        queryClient.invalidateQueries({ queryKey: ['social', 'friend-requests'] });
        queryClient.invalidateQueries({ queryKey: ['social', 'relationships'] });
        queryClient.invalidateQueries({ queryKey: ['social', 'friends'] });
      }

      if (notificationType === NotificationType.NEW_FOLLOWER) {
        // Invalidate followers/following queries
        queryClient.invalidateQueries({ queryKey: ['social', 'followers'] });
        queryClient.invalidateQueries({ queryKey: ['social', 'relationships'] });
      }

      // Post and reaction notifications - Real-time social updates
      if (notificationType === NotificationType.POST_LIKED ||
          notificationType === NotificationType.COMMENT_LIKED) {
        const postId = notificationData?.postId;
        if (postId) {
          // Invalidate specific post reactions
          queryClient.invalidateQueries({ queryKey: ['social', 'post-reactions', postId] });
          // Invalidate feed to show updated reaction counts
          queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
          // Invalidate user posts if it's the user's own post
          queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });
        }
      }

      if (notificationType === NotificationType.POST_COMMENTED) {
        const postId = notificationData?.postId;
        if (postId) {
          // Invalidate post comments
          queryClient.invalidateQueries({ queryKey: ['social', 'comments', postId] });
          // Invalidate feed to show updated comment counts
          queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
          // Invalidate user posts to update comment counts
          queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });
        }
      }

      if (notificationType === NotificationType.POST_SHARED ||
          notificationType === NotificationType.POST_QUOTED) {
        const postId = notificationData?.postId;
        if (postId) {
          // Invalidate feed to show new shares/quotes
          queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
          // Invalidate user posts to update share counts
          queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });
        }
      }
    };

    const handleNotificationRead = (data: { notificationId: string; timestamp: Date }) => {
      console.log('📖 Notification marked as read:', data);
      // Update state to reflect the read status change
      setNotifications(prev => ({
        ...prev,
        lastUpdate: new Date(),
      }));

      // Invalidate notification queries to refresh read status
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    };

    const handleUnreadCountUpdate = (data: UnreadCountUpdateEvent) => {
      console.log('📊 Unread count updated:', data);
      setNotifications(prev => ({
        ...prev,
        lastUpdate: new Date(),
      }));

      // Overwrite the cached count directly so consumers of useUnreadCount()
      // reflect it immediately, then reconcile with the server in the background.
      queryClient.setQueryData(notificationKeys.unreadCount(), { count: data.count });
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
    };

    const handleBulkNotifications = (data: NotificationUpdateEvent[]) => {
      console.log('📦 Bulk notifications received:', data);
      // For now, we'll just update the latest notification if there's one
      if (data.length > 0) {
        setNotifications(prev => ({
          ...prev,
          latestNotification: data[data.length - 1].notification, // Get the most recent one
          lastUpdate: new Date(),
        }));

        // Invalidate notification queries to refresh the list
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
        queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
      }
    };

    const handleRequestUnreadCount = () => {
      console.log('📬 Requesting unread count...');
      // No specific data needed for this event
    };

    const handleMarkNotificationRead = (data: { notificationId: string }) => {
      console.log('📬 Marking notification as read:', data);
      // No specific data needed for this event
    };

    // ============================================================================
    // REGISTER EVENT LISTENERS
    // ============================================================================

    on(NOTIFICATION_EVENT_PATTERNS.NEW_NOTIFICATION, (...args) =>
      handleNewNotification(args[0] as NotificationUpdateEvent)
    );
    on(NOTIFICATION_EVENT_PATTERNS.NOTIFICATION_READ, (...args) =>
      handleNotificationRead(args[0] as { notificationId: string; timestamp: Date })
    );
    on(NOTIFICATION_EVENT_PATTERNS.UNREAD_COUNT_UPDATE, (...args) =>
      handleUnreadCountUpdate(args[0] as UnreadCountUpdateEvent)
    );
    on(NOTIFICATION_EVENT_PATTERNS.BULK_NOTIFICATIONS, (...args) =>
      handleBulkNotifications(args[0] as NotificationUpdateEvent[])
    );
    on(NOTIFICATION_EVENT_PATTERNS.REQUEST_UNREAD_COUNT, () =>
      handleRequestUnreadCount()
    );
    on(NOTIFICATION_EVENT_PATTERNS.MARK_NOTIFICATION_READ, (...args) =>
      handleMarkNotificationRead(args[0] as { notificationId: string })
    );

    // ============================================================================
    // CLEANUP EVENT LISTENERS
    // ============================================================================

    return () => {
      off(NOTIFICATION_EVENT_PATTERNS.NEW_NOTIFICATION);
      off(NOTIFICATION_EVENT_PATTERNS.NOTIFICATION_READ);
      off(NOTIFICATION_EVENT_PATTERNS.UNREAD_COUNT_UPDATE);
      off(NOTIFICATION_EVENT_PATTERNS.BULK_NOTIFICATIONS);
      off(NOTIFICATION_EVENT_PATTERNS.REQUEST_UNREAD_COUNT);
      off(NOTIFICATION_EVENT_PATTERNS.MARK_NOTIFICATION_READ);
    };
  }, [socket, on, off, queryClient]);

  // ============================================================================
  // CLEANUP ON DISCONNECT
  // ============================================================================

  useEffect(() => {
    if (!socket?.connected) {
      // Reset notification state on disconnect
      setNotifications({
        latestNotification: null,
        lastUpdate: null,
      });
    }
  }, [socket?.connected]);

  return {
    ...notifications,
    requestUnreadCount,
    markNotificationRead,
  };
}
