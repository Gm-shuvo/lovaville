'use client';

import { httpGet, httpPatch, httpPost } from '@/lib/api';
import type {
  AdminUserListDto,
  AdminUserResponseDto,
  AdvancedUserSearchDto,
  BulkActionResultDto,
  BulkUserActionDto,
  UpdateUserStatusDto,
  UserDemographicsDto,
  UserDetailResponseDto,
  UserGrowthStatsDto,
  UserResponseDto,
  UserStatisticsDto,
} from '@app/common/client';
import { UserStatus } from '@app/common/client';
import { UseMutationResult, UseQueryResult, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

/**
 * Admin API hooks for user management
 */

/**
 * Get admin user list with filtering
 */
export function useAdminUserList(
  filters: AdminUserListDto = {},
  enabled = true
): UseQueryResult<AdminUserResponseDto[], Error> {
  const queryParams = new URLSearchParams();

  if (filters.status) {
    queryParams.append('status', filters.status);
  }
  if (filters.search) {
    queryParams.append('search', filters.search);
  }
  if (filters.limit) {
    queryParams.append('limit', filters.limit.toString());
  }
  if (filters.offset) {
    queryParams.append('offset', filters.offset.toString());
  }

  const queryString = queryParams.toString();
  const url = `/users/admin/list${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['admin', 'users', 'list', filters],
    queryFn: () => httpGet<AdminUserResponseDto[]>(url),
    enabled,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
  });
}

/**
 * Get pending users count
 */
export function usePendingUsersCount(enabled = true): UseQueryResult<{ count: number }, Error> {
  return useQuery({
    queryKey: ['admin', 'users', 'pending', 'count'],
    queryFn: () => httpGet<{ count: number }>('/users/admin/pending/count'),
    enabled,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

/**
 * Get users by status
 */
export function useUsersByStatus(
  status: UserStatus,
  limit = 20,
  enabled = true
): UseQueryResult<AdminUserResponseDto[], Error> {
  return useQuery({
    queryKey: ['admin', 'users', 'status', status, limit],
    queryFn: () => httpGet<AdminUserResponseDto[]>(`/users/admin/status/${status}?limit=${limit}`),
    enabled,
    staleTime: 30 * 1000, // 30 seconds
  });
}

/**
 * Update user status (approve/reject)
 */
export function useUpdateUserStatus(): UseMutationResult<
  UserResponseDto,
  Error,
  { userId: string; updateStatusDto: UpdateUserStatusDto }
> {
  const t = useTranslations('admin.toast');
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, updateStatusDto }: { userId: string; updateStatusDto: UpdateUserStatusDto }) =>
      httpPatch<UserResponseDto>(`/users/admin/${userId}/status`, updateStatusDto),

    onSuccess: (data, variables) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', 'pending', 'count'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', 'status'] });

      // Show success message
      const action = variables.updateStatusDto.status === UserStatus.ACTIVE ? 'userStatusApproved' : 'userStatusUpdated';
      toast.success(t(action));

      // 🆕 TODO: Send email notification to user
      // await emailService.sendStatusChangeNotification(data, variables.updateStatusDto);
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('updateStatusFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Update identity verification status
 */
export function useUpdateIdentityVerification(): UseMutationResult<
  UserResponseDto,
  Error,
  { userId: string; identityVerified: boolean; verificationMethod: string }
> {
  const t = useTranslations('admin.toast');
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, identityVerified, verificationMethod }: {
      userId: string;
      identityVerified: boolean;
      verificationMethod: string;
    }) =>
      httpPatch<UserResponseDto>(`/users/admin/${userId}/identity-verification`, {
        identityVerified,
        verificationMethod,
      }),

    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(t('identityVerificationUpdated'));
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('identityVerificationFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Approve user (convenience method)
 */
export function useApproveUser(): UseMutationResult<
  UserResponseDto,
  Error,
  { userId: string; adminNotes?: string }
> {
  const t = useTranslations('admin.toast');
  const updateUserStatus = useUpdateUserStatus();

  return useMutation({
    mutationFn: ({ userId, adminNotes }: { userId: string; adminNotes?: string }) =>
      updateUserStatus.mutateAsync({
        userId,
        updateStatusDto: {
          status: UserStatus.ACTIVE,
          adminNotes,
        },
      }),

    onSuccess: () => {
      toast.success(t('userApproved'));
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('approveFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Reject user (convenience method)
 */
export function useRejectUser(): UseMutationResult<
  UserResponseDto,
  Error,
  { userId: string; rejectionReason: string; adminNotes?: string }
> {
  const t = useTranslations('admin.toast');
  const updateUserStatus = useUpdateUserStatus();

  return useMutation({
    mutationFn: ({ userId, rejectionReason, adminNotes }: {
      userId: string;
      rejectionReason: string;
      adminNotes?: string;
    }) =>
      updateUserStatus.mutateAsync({
        userId,
        updateStatusDto: {
          status: UserStatus.BLOCKED,
          rejectionReason,
          adminNotes,
        },
      }),

    onSuccess: () => {
      toast.success(t('userRejected'));
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('rejectFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Combined admin API hook for convenience
 */
export function useAdminApi(): {
  updateUserStatus: UseMutationResult<UserResponseDto, Error, { userId: string; updateStatusDto: UpdateUserStatusDto }>;
  approveUser: UseMutationResult<UserResponseDto, Error, { userId: string; adminNotes?: string }>;
  rejectUser: UseMutationResult<UserResponseDto, Error, { userId: string; rejectionReason: string; adminNotes?: string }>;
  isUpdating: boolean;
  isApproving: boolean;
  isRejecting: boolean;
  updateStatus: (variables: { userId: string; updateStatusDto: UpdateUserStatusDto }) => void;
  approve: (variables: { userId: string; adminNotes?: string }) => void;
  reject: (variables: { userId: string; rejectionReason: string; adminNotes?: string }) => void;
} {
  const updateUserStatus = useUpdateUserStatus();
  const approveUser = useApproveUser();
  const rejectUser = useRejectUser();

  return {
    // Mutations
    updateUserStatus,
    approveUser,
    rejectUser,

    // Loading states
    isUpdating: updateUserStatus.isPending,
    isApproving: approveUser.isPending,
    isRejecting: rejectUser.isPending,

    // Actions
    updateStatus: updateUserStatus.mutate,
    approve: approveUser.mutate,
    reject: rejectUser.mutate,
  };
}

// ============================================================================
// Enhanced Admin Hooks
// ============================================================================

/**
 * Get detailed user information for admin view
 */
export function useAdminUserDetail(
  userId: string,
  enabled = true
): UseQueryResult<UserDetailResponseDto, Error> {
  return useQuery({
    queryKey: ['admin', 'users', 'detail', userId],
    queryFn: () => httpGet<UserDetailResponseDto>(`/users/admin/${userId}/detail`),
    enabled: enabled && !!userId,
    staleTime: 30 * 1000, // 30 seconds
  });
}

/**
 * Get comprehensive user statistics
 */
export function useUserStatistics(enabled = true): UseQueryResult<UserStatisticsDto, Error> {
  return useQuery({
    queryKey: ['admin', 'users', 'statistics'],
    queryFn: () => httpGet<UserStatisticsDto>('/users/admin/statistics'),
    enabled,
    staleTime: 60 * 1000, // 1 minute
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });
}

/**
 * Get user growth statistics over time
 */
export function useUserGrowthStats(
  days = 30,
  enabled = true
): UseQueryResult<UserGrowthStatsDto[], Error> {
  return useQuery({
    queryKey: ['admin', 'users', 'growth-stats', days],
    queryFn: () => httpGet<UserGrowthStatsDto[]>(`/users/admin/growth-stats?days=${days}`),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get user demographics
 */
export function useUserDemographics(enabled = true): UseQueryResult<UserDemographicsDto, Error> {
  return useQuery({
    queryKey: ['admin', 'users', 'demographics'],
    queryFn: () => httpGet<UserDemographicsDto>('/users/admin/demographics'),
    enabled,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Advanced user search with multiple filters
 */
export function useAdvancedUserSearch(): UseMutationResult<
  AdminUserResponseDto[],
  Error,
  AdvancedUserSearchDto
> {
  const t = useTranslations('admin.toast');

  return useMutation({
    mutationFn: (searchDto: AdvancedUserSearchDto) =>
      httpPost<AdminUserResponseDto[]>('/users/admin/search', searchDto),

    onError: (error: Error) => {
      const errorMessage = error.message || t('searchFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Bulk user actions
 */
export function useBulkUserAction(): UseMutationResult<
  BulkActionResultDto,
  Error,
  BulkUserActionDto
> {
  const t = useTranslations('admin.toast');
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bulkActionDto: BulkUserActionDto) =>
      httpPost<BulkActionResultDto>('/users/admin/bulk-action', bulkActionDto),

    onSuccess: (data, variables) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });

      // Show success message
      const { successful, failed, totalRequested } = data;
      if (failed === 0) {
        toast.success(t('bulkActionSuccess', { action: variables.action, count: successful }));
      } else {
        toast.warning(t('bulkActionPartial', {
          action: variables.action,
          successful,
          total: totalRequested,
          failed
        }));
      }
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('bulkActionFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Block user (convenience method)
 */
export function useBlockUser(): UseMutationResult<
  BulkActionResultDto,
  Error,
  { userId: string; reason?: string }
> {
  const t = useTranslations('admin.toast');
  const bulkAction = useBulkUserAction();

  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason?: string }) =>
      bulkAction.mutateAsync({
        userIds: [userId],
        action: 'block',
        reason,
      }),

    onSuccess: () => {
      toast.success(t('userBlocked'));
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('blockFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Unblock user (convenience method)
 */
export function useUnblockUser(): UseMutationResult<
  BulkActionResultDto,
  Error,
  { userId: string; reason?: string }
> {
  const t = useTranslations('admin.toast');
  const bulkAction = useBulkUserAction();

  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason?: string }) =>
      bulkAction.mutateAsync({
        userIds: [userId],
        action: 'unblock',
        reason,
      }),

    onSuccess: () => {
      toast.success(t('userUnblocked'));
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('unblockFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Suspend user (convenience method)
 */
export function useSuspendUser(): UseMutationResult<
  BulkActionResultDto,
  Error,
  { userId: string; reason?: string; suspensionUntil?: string }
> {
  const t = useTranslations('admin.toast');
  const bulkAction = useBulkUserAction();

  return useMutation({
    mutationFn: ({ userId, reason, suspensionUntil }: {
      userId: string;
      reason?: string;
      suspensionUntil?: string;
    }) =>
      bulkAction.mutateAsync({
        userIds: [userId],
        action: 'suspend',
        reason,
        suspensionUntil,
      }),

    onSuccess: () => {
      toast.success(t('userSuspended'));
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('suspendFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Delete user account (convenience method)
 */
export function useDeleteUser(): UseMutationResult<
  BulkActionResultDto,
  Error,
  { userId: string; reason?: string }
> {
  const t = useTranslations('admin.toast');
  const bulkAction = useBulkUserAction();

  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason?: string }) =>
      bulkAction.mutateAsync({
        userIds: [userId],
        action: 'delete',
        reason,
      }),

    onSuccess: () => {
      toast.success(t('userDeleted'));
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('deleteFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Verify user email (convenience method)
 */
export function useVerifyUserEmail(): UseMutationResult<
  BulkActionResultDto,
  Error,
  { userId: string }
> {
  const t = useTranslations('admin.toast');
  const bulkAction = useBulkUserAction();

  return useMutation({
    mutationFn: ({ userId }: { userId: string }) =>
      bulkAction.mutateAsync({
        userIds: [userId],
        action: 'verify_email',
      }),

    onSuccess: () => {
      toast.success(t('emailVerified'));
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('verifyEmailFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Enhanced admin API hook for all functionality
 */
export function useEnhancedAdminApi(): {
  // Statistics
  statistics: UseQueryResult<UserStatisticsDto, Error>;
  growthStats: UseQueryResult<UserGrowthStatsDto[], Error>;
  demographics: UseQueryResult<UserDemographicsDto, Error>;

  // Search
  advancedSearch: UseMutationResult<AdminUserResponseDto[], Error, AdvancedUserSearchDto>;

  // Bulk operations
  bulkAction: UseMutationResult<BulkActionResultDto, Error, BulkUserActionDto>;

  // Individual user actions
  blockUser: UseMutationResult<BulkActionResultDto, Error, { userId: string; reason?: string }>;
  unblockUser: UseMutationResult<BulkActionResultDto, Error, { userId: string; reason?: string }>;
  suspendUser: UseMutationResult<BulkActionResultDto, Error, { userId: string; reason?: string; suspensionUntil?: string }>;
  deleteUser: UseMutationResult<BulkActionResultDto, Error, { userId: string; reason?: string }>;
  verifyEmail: UseMutationResult<BulkActionResultDto, Error, { userId: string }>;

  // Loading states
  isBlockingUser: boolean;
  isUnblockingUser: boolean;
  isSuspendingUser: boolean;
  isDeletingUser: boolean;
  isVerifyingEmail: boolean;
  isBulkProcessing: boolean;
  isSearching: boolean;

  // Actions
  performBulkAction: (variables: BulkUserActionDto) => void;
  searchUsers: (variables: AdvancedUserSearchDto) => void;
  blockUserAction: (variables: { userId: string; reason?: string }) => void;
  unblockUserAction: (variables: { userId: string; reason?: string }) => void;
  suspendUserAction: (variables: { userId: string; reason?: string; suspensionUntil?: string }) => void;
  deleteUserAction: (variables: { userId: string; reason?: string }) => void;
  verifyEmailAction: (variables: { userId: string }) => void;
} {
  const statistics = useUserStatistics();
  const growthStats = useUserGrowthStats();
  const demographics = useUserDemographics();

  const advancedSearch = useAdvancedUserSearch();
  const bulkAction = useBulkUserAction();

  const blockUser = useBlockUser();
  const unblockUser = useUnblockUser();
  const suspendUser = useSuspendUser();
  const deleteUser = useDeleteUser();
  const verifyEmail = useVerifyUserEmail();

  return {
    // Data
    statistics,
    growthStats,
    demographics,

    // Mutations
    advancedSearch,
    bulkAction,
    blockUser,
    unblockUser,
    suspendUser,
    deleteUser,
    verifyEmail,

    // Loading states
    isBlockingUser: blockUser.isPending,
    isUnblockingUser: unblockUser.isPending,
    isSuspendingUser: suspendUser.isPending,
    isDeletingUser: deleteUser.isPending,
    isVerifyingEmail: verifyEmail.isPending,
    isBulkProcessing: bulkAction.isPending,
    isSearching: advancedSearch.isPending,

    // Actions
    performBulkAction: bulkAction.mutate,
    searchUsers: advancedSearch.mutate,
    blockUserAction: blockUser.mutate,
    unblockUserAction: unblockUser.mutate,
    suspendUserAction: suspendUser.mutate,
    deleteUserAction: deleteUser.mutate,
    verifyEmailAction: verifyEmail.mutate,
  };
}

export default useAdminApi;

// ============================================================
// POST MODERATION HOOKS
// ============================================================

/**
 * Interface for pending post moderation
 */
export interface PendingPostModeration {
  id: string;
  contentId: string;
  contentType: 'post' | 'comment';
  authorId: string;
  content: string;
  status: string;
  decision: string;
  confidence: number | null;
  reasons: string[];
  explanation: string | null;
  reviewRequired: boolean;
  createdAt: Date;
  updatedAt: Date;
  author: {
    id: string;
    nickname?: string;
    firstName?: string;
    lastName?: string;
    fullName?: string;
  } | null;
  media?: Array<{
    id: string;
    fileKey: string;
    url: string;
    type: string;
    order: number;
  }>;
  tags?: Array<{
    id: string;
    userId: string;
    status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
    respondedAt?: Date;
    user: {
      id: string;
      nickname: string;
      firstName: string;
      lastName: string;
      fullName: string;
    } | null;
  }>;
}

/**
 * Get all pending posts for admin moderation
 */
export function usePendingPosts(limit = 50, enabled = true): UseQueryResult<PendingPostModeration[], Error> {
  return useQuery({
    queryKey: ['admin', 'moderation', 'pending-posts', limit],
    queryFn: async () => {
      const response = await httpGet<PendingPostModeration[]>(
        `/social/admin/moderation/posts/pending?limit=${limit}`
      );
      return response;
    },
    enabled,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute
  });
}

/**
 * Approve a post (admin action)
 */
export function useApprovePost(): UseMutationResult<
  { success: boolean; moderation: PendingPostModeration },
  Error,
  { moderationId: string }
> {
  const t = useTranslations('admin.toast');
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ moderationId }: { moderationId: string }) => {
      return await httpPatch<{ success: boolean; moderation: PendingPostModeration }>(
        `/social/admin/moderation/${moderationId}/approve`,
        {}
      );
    },
    onSuccess: () => {
      // Invalidate pending posts query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['admin', 'moderation', 'pending-posts'] });
      // Invalidate feed to show newly approved post
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });

      toast.success(t('postApprovedTitle'), {
        description: t('postApprovedDesc'),
      });
    },
    onError: (error) => {
      toast.error(t('approvalFailedTitle'), {
        description: error.message || t('approvalFailedDesc'),
      });
    },
  });
}

/**
 * Reject a post (admin action)
 */
export function useRejectPost(): UseMutationResult<
  { success: boolean; moderation: PendingPostModeration },
  Error,
  { moderationId: string; reason?: string }
> {
  const t = useTranslations('admin.toast');
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ moderationId, reason }: { moderationId: string; reason?: string }) => {
      return await httpPatch<{ success: boolean; moderation: PendingPostModeration }>(
        `/social/admin/moderation/${moderationId}/reject`,
        { reason }
      );
    },
    onSuccess: () => {
      // Invalidate pending posts query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['admin', 'moderation', 'pending-posts'] });

      toast.success(t('postRejectedTitle'), {
        description: t('postRejectedDesc'),
      });
    },
    onError: (error) => {
      toast.error(t('rejectionFailedTitle'), {
        description: error.message || t('rejectionFailedDesc'),
      });
    },
  });
}
