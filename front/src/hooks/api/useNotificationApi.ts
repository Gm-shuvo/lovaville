import { api } from '@/lib/api';
import {
    BaseResponseDto,
    CreateNotificationAdminDto,
    CreateNotificationClientDto,
    NotificationListResponseDto,
    NotificationResponseDto,
    NotificationStatsResponseDto,
    NotificationType
} from '@app/common/client';
import { UseMutationResult, UseQueryResult, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

// Use shared types from common library
export type NotificationData = NotificationResponseDto;
export type NotificationListResponse = NotificationListResponseDto;
export type NotificationStats = NotificationStatsResponseDto;
export type CreateNotificationPayload = CreateNotificationClientDto;
export type CreateNotificationToUserPayload = CreateNotificationAdminDto;

// API Error type for better error handling
export interface ApiError {
  response?: {
    data?: BaseResponseDto<null>;
  };
}

// Export the shared NotificationType for convenience
export { NotificationType };

export interface UserForTesting {
  id: string;
  email: string;
  name: string;
  isCurrentUser: boolean;
}

export interface GetNotificationsParams {
  type?: NotificationType;
  unreadOnly?: boolean;
  readOnly?: boolean;
  limit?: number;
  offset?: number;
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const notificationKeys = {
  all: ['notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (params: GetNotificationsParams) => [...notificationKeys.lists(), params] as const,
  unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
  stats: () => [...notificationKeys.all, 'stats'] as const,
  detail: (id: string) => [...notificationKeys.all, 'detail', id] as const,
};

// ============================================================================
// API FUNCTIONS
// ============================================================================

const notificationApi = {
  // Get user notifications with filtering and pagination
  getNotifications: async (params: GetNotificationsParams = {}): Promise<NotificationListResponse> => {
    const searchParams = new URLSearchParams();

    if (params.type) searchParams.append('type', params.type);
    if (params.unreadOnly !== undefined) searchParams.append('unreadOnly', params.unreadOnly.toString());
    if (params.readOnly !== undefined) searchParams.append('readOnly', params.readOnly.toString());
    if (params.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params.offset !== undefined) searchParams.append('offset', params.offset.toString());

    const response = await api.get<BaseResponseDto<NotificationListResponse>>(`/notifications?${searchParams.toString()}`);
    return response.data.data!;
  },

  // Get unread notification count
  getUnreadCount: async (): Promise<{ count: number }> => {
    const response = await api.get<BaseResponseDto<{ count: number }>>('/notifications/unread-count');
    return response.data.data!;
  },

  // Get notification statistics
  getStats: async (): Promise<NotificationStats> => {
    const response = await api.get<BaseResponseDto<NotificationStats>>('/notifications/stats');
    return response.data.data!;
  },

  // Get single notification by ID
  getNotificationById: async (id: string): Promise<NotificationData> => {
    const response = await api.get<BaseResponseDto<NotificationData>>(`/notifications/${id}`);
    return response.data.data!;
  },

  // Create new notification (for authenticated user)
  createNotification: async (payload: CreateNotificationPayload): Promise<NotificationData> => {
    const response = await api.post<BaseResponseDto<NotificationData>>('/notifications', payload);
    return response.data.data!;
  },

  // Create notification for specific user (admin/testing)
  createNotificationToUser: async (payload: CreateNotificationToUserPayload): Promise<NotificationData> => {
    const response = await api.post<BaseResponseDto<NotificationData>>('/notifications/admin/send-to-user', payload);
    return response.data.data!;
  },

  // Get users for testing
  getUsersForTesting: async (limit = 10): Promise<UserForTesting[]> => {
    const response = await api.get<BaseResponseDto<UserForTesting[]>>(`/notifications/users/for-testing?limit=${limit}`);
    return response.data.data!;
  },

  // Mark notification as read
  markAsRead: async (id: string): Promise<NotificationData> => {
    const response = await api.patch<BaseResponseDto<NotificationData>>(`/notifications/${id}/read`, { isRead: true });
    return response.data.data!;
  },

  // Mark notification as unread
  markAsUnread: async (id: string): Promise<NotificationData> => {
    const response = await api.patch<BaseResponseDto<NotificationData>>(`/notifications/${id}/unread`);
    return response.data.data!;
  },

  // Mark all notifications as read
  markAllAsRead: async (): Promise<{ count: number; message: string }> => {
    const response = await api.patch<BaseResponseDto<{ count: number; message: string }>>('/notifications/mark-all-read');
    return response.data.data!;
  },

  // Delete notification
  deleteNotification: async (id: string): Promise<{ message: string }> => {
    const response = await api.delete<BaseResponseDto<{ message: string }>>(`/notifications/${id}`);
    return response.data.data!;
  },

  // Bulk delete notifications
  bulkDelete: async (notificationIds: string[]): Promise<{ count: number; message: string }> => {
    const response = await api.delete<BaseResponseDto<{ count: number; message: string }>>('/notifications/bulk-delete', {
      data: { notificationIds }
    });
    return response.data.data!;
  },

  // Bulk mark as read
  bulkMarkAsRead: async (notificationIds: string[], isRead = true): Promise<{ count: number; message: string }> => {
    const response = await api.patch<BaseResponseDto<{ count: number; message: string }>>('/notifications/bulk-mark-read', {
      notificationIds,
      isRead
    });
    return response.data.data!;
  },
};

// ============================================================================
// REACT QUERY HOOKS
// ============================================================================

/**
 * Hook to get user notifications with filtering and pagination
 */
export const useNotifications = (params: GetNotificationsParams = {}): UseQueryResult<NotificationListResponse> => {
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: () => notificationApi.getNotifications(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to get unread notification count
 */
export const useUnreadCount = (): UseQueryResult<{ count: number }> => {
  return useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: notificationApi.getUnreadCount,
    refetchInterval: 1000 * 30, // Refetch every 30 seconds
    staleTime: 1000 * 15, // 15 seconds
  });
};

/**
 * Hook to get notification statistics
 */
export const useNotificationStats = (): UseQueryResult<NotificationStats> => {
  return useQuery({
    queryKey: notificationKeys.stats(),
    queryFn: notificationApi.getStats,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
};

/**
 * Hook to get single notification by ID
 */
export const useNotification = (id: string): UseQueryResult<NotificationData> => {
  return useQuery({
    queryKey: notificationKeys.detail(id),
    queryFn: () => notificationApi.getNotificationById(id),
    enabled: !!id,
  });
};

/**
 * Hook to create new notification for authenticated user
 */
export const useCreateNotification = (): UseMutationResult<NotificationData, ApiError, CreateNotificationPayload> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: notificationApi.createNotification,
    onSuccess: () => {
      // Invalidate and refetch notification lists
      queryClient.invalidateQueries({ queryKey: notificationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
      queryClient.invalidateQueries({ queryKey: notificationKeys.stats() });
      toast.success('Notification created successfully');
    },
    onError: (error: ApiError) => {
      toast.error(error?.response?.data?.message || 'Failed to create notification');
    },
  });
};

/**
 * Hook to create notification for specific user (admin/testing)
 */
export const useCreateNotificationToUser = (): UseMutationResult<NotificationData, ApiError, CreateNotificationToUserPayload> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: notificationApi.createNotificationToUser,
    onSuccess: () => {
      // Invalidate and refetch notification lists
      queryClient.invalidateQueries({ queryKey: notificationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
      queryClient.invalidateQueries({ queryKey: notificationKeys.stats() });
      toast.success('Notification sent to user successfully');
    },
    onError: (error: ApiError) => {
      toast.error(error?.response?.data?.message || 'Failed to send notification to user');
    },
  });
};

/**
 * Hook to get users for testing
 */
export const useUsersForTesting = (): UseQueryResult<UserForTesting[]> => {
  return useQuery({
    queryKey: ['users', 'for-testing'],
    queryFn: () => notificationApi.getUsersForTesting(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to mark notification as read
 */
export const useMarkAsRead = (): UseMutationResult<NotificationData, ApiError, string> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: notificationApi.markAsRead,
    onSuccess: (data, notificationId) => {
      // Update the specific notification in cache
      queryClient.setQueryData(
        notificationKeys.detail(notificationId),
        data
      );

      // Update notification in lists
      queryClient.setQueriesData(
        { queryKey: notificationKeys.lists() },
        (oldData: NotificationListResponse | undefined) => {
          if (!oldData) return oldData;

          return {
            ...oldData,
            notifications: oldData.notifications.map(notification =>
              notification.id === notificationId
                ? { ...notification, isRead: true, readAt: new Date() }
                : notification
            ),
            unreadCount: Math.max(0, oldData.unreadCount - 1),
          };
        }
      );

      // Update unread count
      queryClient.setQueryData(
        notificationKeys.unreadCount(),
        (oldData: { count: number } | undefined) => ({
          count: Math.max(0, (oldData?.count || 0) - 1)
        })
      );
    },
    onError: (error: ApiError) => {
      toast.error(error?.response?.data?.message || 'Failed to mark notification as read');
    },
  });
};

/**
 * Hook to mark notification as unread
 */
export const useMarkAsUnread = (): UseMutationResult<NotificationData, ApiError, string> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: notificationApi.markAsUnread,
    onSuccess: (data, notificationId) => {
      // Update the specific notification in cache
      queryClient.setQueryData(
        notificationKeys.detail(notificationId),
        data
      );

      // Update notification in lists
      queryClient.setQueriesData(
        { queryKey: notificationKeys.lists() },
        (oldData: NotificationListResponse | undefined) => {
          if (!oldData) return oldData;

          return {
            ...oldData,
            notifications: oldData.notifications.map(notification =>
              notification.id === notificationId
                ? { ...notification, isRead: false, readAt: undefined }
                : notification
            ),
            unreadCount: oldData.unreadCount + 1,
          };
        }
      );

      // Update unread count
      queryClient.setQueryData(
        notificationKeys.unreadCount(),
        (oldData: { count: number } | undefined) => ({
          count: (oldData?.count || 0) + 1
        })
      );
    },
    onError: (error: ApiError) => {
      toast.error(error?.response?.data?.message || 'Failed to mark notification as unread');
    },
  });
};

/**
 * Hook to mark all notifications as read
 */
export const useMarkAllAsRead = (): UseMutationResult<{ count: number; message: string }, ApiError, void> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: notificationApi.markAllAsRead,
    onSuccess: (data) => {
      // Update all notification lists
      queryClient.setQueriesData(
        { queryKey: notificationKeys.lists() },
        (oldData: NotificationListResponse | undefined) => {
          if (!oldData) return oldData;

          return {
            ...oldData,
            notifications: oldData.notifications.map(notification => ({
              ...notification,
              isRead: true,
              readAt: new Date(),
            })),
            unreadCount: 0,
          };
        }
      );

      // Update unread count to 0
      queryClient.setQueryData(
        notificationKeys.unreadCount(),
        { count: 0 }
      );

      // Invalidate stats
      queryClient.invalidateQueries({ queryKey: notificationKeys.stats() });

      toast.success(`Marked ${data.count} notifications as read`);
    },
    onError: (error: ApiError) => {
      toast.error(error?.response?.data?.message || 'Failed to mark all notifications as read');
    },
  });
};

/**
 * Hook to delete notification
 */
export const useDeleteNotification = (): UseMutationResult<{ message: string }, ApiError, string> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: notificationApi.deleteNotification,
    onSuccess: (data, notificationId) => {
      // Remove notification from lists
      queryClient.setQueriesData(
        { queryKey: notificationKeys.lists() },
        (oldData: NotificationListResponse | undefined) => {
          if (!oldData) return oldData;

          const notification = oldData.notifications.find(n => n.id === notificationId);
          const wasUnread = notification && !notification.isRead;

          return {
            ...oldData,
            notifications: oldData.notifications.filter(n => n.id !== notificationId),
            total: oldData.total - 1,
            unreadCount: wasUnread ? oldData.unreadCount - 1 : oldData.unreadCount,
          };
        }
      );

      // Remove from detail cache
      queryClient.removeQueries({ queryKey: notificationKeys.detail(notificationId) });

      // Update unread count if needed
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
      queryClient.invalidateQueries({ queryKey: notificationKeys.stats() });

      toast.success('Notification deleted successfully');
    },
    onError: (error: ApiError) => {
      toast.error(error?.response?.data?.message || 'Failed to delete notification');
    },
  });
};

/**
 * Hook to bulk delete notifications
 */
export const useBulkDeleteNotifications = (): UseMutationResult<{ count: number; message: string }, ApiError, string[]> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: notificationApi.bulkDelete,
    onSuccess: (data, notificationIds) => {
      // Remove notifications from lists
      queryClient.setQueriesData(
        { queryKey: notificationKeys.lists() },
        (oldData: NotificationListResponse | undefined) => {
          if (!oldData) return oldData;

          const deletedUnreadCount = oldData.notifications
            .filter(n => notificationIds.includes(n.id) && !n.isRead)
            .length;

          return {
            ...oldData,
            notifications: oldData.notifications.filter(n => !notificationIds.includes(n.id)),
            total: oldData.total - data.count,
            unreadCount: oldData.unreadCount - deletedUnreadCount,
          };
        }
      );

      // Remove from detail caches
      notificationIds.forEach(id => {
        queryClient.removeQueries({ queryKey: notificationKeys.detail(id) });
      });

      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
      queryClient.invalidateQueries({ queryKey: notificationKeys.stats() });

      toast.success(data.message);
    },
    onError: (error: ApiError) => {
      toast.error(error?.response?.data?.message || 'Failed to delete notifications');
    },
  });
};

/**
 * Hook to bulk mark notifications as read/unread
 */
export const useBulkMarkAsRead = (): UseMutationResult<{ count: number; message: string }, ApiError, { notificationIds: string[]; isRead: boolean }> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ notificationIds, isRead }: { notificationIds: string[]; isRead: boolean }) =>
      notificationApi.bulkMarkAsRead(notificationIds, isRead),
    onSuccess: (data, { notificationIds, isRead }) => {
      // Update notifications in lists
      queryClient.setQueriesData(
        { queryKey: notificationKeys.lists() },
        (oldData: NotificationListResponse | undefined) => {
          if (!oldData) return oldData;

          const updatedNotifications = oldData.notifications.map(notification =>
            notificationIds.includes(notification.id)
              ? {
                  ...notification,
                  isRead,
                  readAt: isRead ? new Date() : undefined
                }
              : notification
          );

          const unreadCountChange = oldData.notifications
            .filter(n => notificationIds.includes(n.id))
            .reduce((acc, n) => {
              if (isRead && !n.isRead) return acc - 1; // marking unread as read
              if (!isRead && n.isRead) return acc + 1; // marking read as unread
              return acc;
            }, 0);

          return {
            ...oldData,
            notifications: updatedNotifications,
            unreadCount: Math.max(0, oldData.unreadCount + unreadCountChange),
          };
        }
      );

      // Update unread count
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
      queryClient.invalidateQueries({ queryKey: notificationKeys.stats() });

      toast.success(data.message);
    },
    onError: (error: ApiError) => {
      toast.error(error?.response?.data?.message || 'Failed to update notifications');
    },
  });
};
