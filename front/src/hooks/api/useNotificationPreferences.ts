'use client';

import { UseMutationResult, UseQueryResult, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { httpGet, httpPatch } from '@/lib/api';
import { NOTIFICATION_ROUTES } from '@app/microservices';

// Types for notification preferences
export interface NotificationPreference {
  id: string;
  userId: string;
  type: NotificationType;
  emailEnabled: boolean;
  pushEnabled: boolean;
  socketEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export enum NotificationType {
  FRIEND_REQUEST_RECEIVED = 'FRIEND_REQUEST_RECEIVED',
  FRIEND_REQUEST_ACCEPTED = 'FRIEND_REQUEST_ACCEPTED',
  FRIEND_REQUEST_DECLINED = 'FRIEND_REQUEST_DECLINED',
  NEW_FOLLOWER = 'NEW_FOLLOWER',
  PROFILE_VIEWED = 'PROFILE_VIEWED',
  SYSTEM_ANNOUNCEMENT = 'SYSTEM_ANNOUNCEMENT',
  SECURITY_ALERT = 'SECURITY_ALERT',
  POST_LIKED = 'POST_LIKED',
  POST_COMMENTED = 'POST_COMMENTED',
  POST_SHARED = 'POST_SHARED',
  POST_QUOTED = 'POST_QUOTED',
  COMMENT_LIKED = 'COMMENT_LIKED',
  USER_TAGGED = 'USER_TAGGED',
  USER_MENTIONED = 'USER_MENTIONED',
  POST_APPROVED = 'POST_APPROVED',
  POST_REJECTED = 'POST_REJECTED',
  POST_VISIBLE = 'POST_VISIBLE',
  BIO_PENDING_APPROVAL = 'BIO_PENDING_APPROVAL',
  BIO_APPROVED = 'BIO_APPROVED',
  BIO_REJECTED = 'BIO_REJECTED',
  PROFILE_REPORT_APPROVED = 'PROFILE_REPORT_APPROVED',
  PROFILE_REPORT_REJECTED = 'PROFILE_REPORT_REJECTED',
  PRIVATE_ALBUM_ACCESS_REQUESTED = 'PRIVATE_ALBUM_ACCESS_REQUESTED',
  PRIVATE_ALBUM_ACCESS_GRANTED = 'PRIVATE_ALBUM_ACCESS_GRANTED',
  PRIVATE_ALBUM_ACCESS_REJECTED = 'PRIVATE_ALBUM_ACCESS_REJECTED',
  PRIVATE_ALBUM_ACCESS_REVOKED = 'PRIVATE_ALBUM_ACCESS_REVOKED',
  ADMIN_CONVERSATION_NEW_MESSAGE = 'ADMIN_CONVERSATION_NEW_MESSAGE',
  ADMIN_CONVERSATION_STATUS_CHANGED = 'ADMIN_CONVERSATION_STATUS_CHANGED',
  ADMIN_CONVERSATION_CREATED = 'ADMIN_CONVERSATION_CREATED',
}

export interface UpdateNotificationPreferencesData {
  preferences: Array<{
    type: NotificationType;
    emailEnabled?: boolean;
    pushEnabled?: boolean;
    socketEnabled?: boolean;
  }>;
}

/**
 * Get user notification preferences query hook
 */
export function useNotificationPreferences(): UseQueryResult<NotificationPreference[], Error> {
  return useQuery({
    queryKey: ['notifications', 'preferences'],
    queryFn: () => httpGet<NotificationPreference[]>(NOTIFICATION_ROUTES.GET_USER_PREFERENCES),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Update notification preferences mutation hook
 */
export function useUpdateNotificationPreferences(): UseMutationResult<
  NotificationPreference[],
  Error,
  UpdateNotificationPreferencesData['preferences']
> {
  const t = useTranslations('notificationPreferences.toast');
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (preferences: UpdateNotificationPreferencesData['preferences']) =>
      httpPatch<NotificationPreference[]>(NOTIFICATION_ROUTES.UPDATE_PREFERENCES, preferences),

    onSuccess: (data) => {
      // Update the preferences cache
      queryClient.setQueryData(['notifications', 'preferences'], data);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });

      toast.success(t('updateSuccess'));
    },

    onError: (error: Error) => {
      const errorMessage = error.message || t('updateFailed');
      toast.error(errorMessage);
    },
  });
}

/**
 * Helper function to get notification type display name
 */
export function getNotificationTypeDisplayName(type: NotificationType, t: (key: string) => string): string {
  const typeKeyMap: Record<NotificationType, string> = {
    [NotificationType.FRIEND_REQUEST_RECEIVED]: 'types.friendRequestReceived',
    [NotificationType.FRIEND_REQUEST_ACCEPTED]: 'types.friendRequestAccepted',
    [NotificationType.FRIEND_REQUEST_DECLINED]: 'types.friendRequestDeclined',
    [NotificationType.NEW_FOLLOWER]: 'types.newFollower',
    [NotificationType.PROFILE_VIEWED]: 'types.profileViewed',
    [NotificationType.SYSTEM_ANNOUNCEMENT]: 'types.systemAnnouncement',
    [NotificationType.SECURITY_ALERT]: 'types.securityAlert',
    [NotificationType.POST_LIKED]: 'types.postLiked',
    [NotificationType.POST_COMMENTED]: 'types.postCommented',
    [NotificationType.POST_SHARED]: 'types.postShared',
    [NotificationType.POST_QUOTED]: 'types.postQuoted',
    [NotificationType.COMMENT_LIKED]: 'types.commentLiked',
    [NotificationType.USER_TAGGED]: 'types.userTagged',
    [NotificationType.USER_MENTIONED]: 'types.userMentioned',
    [NotificationType.POST_APPROVED]: 'types.postApproved',
    [NotificationType.POST_REJECTED]: 'types.postRejected',
    [NotificationType.POST_VISIBLE]: 'types.postVisible',
    [NotificationType.BIO_PENDING_APPROVAL]: 'types.bioPendingApproval',
    [NotificationType.BIO_APPROVED]: 'types.bioApproved',
    [NotificationType.BIO_REJECTED]: 'types.bioRejected',
    [NotificationType.PROFILE_REPORT_APPROVED]: 'types.profileReportApproved',
    [NotificationType.PROFILE_REPORT_REJECTED]: 'types.profileReportRejected',
    [NotificationType.PRIVATE_ALBUM_ACCESS_REQUESTED]: 'types.privateAlbumAccessRequested',
    [NotificationType.PRIVATE_ALBUM_ACCESS_GRANTED]: 'types.privateAlbumAccessGranted',
    [NotificationType.PRIVATE_ALBUM_ACCESS_REJECTED]: 'types.privateAlbumAccessRejected',
    [NotificationType.PRIVATE_ALBUM_ACCESS_REVOKED]: 'types.privateAlbumAccessRevoked',
    [NotificationType.ADMIN_CONVERSATION_NEW_MESSAGE]: 'types.adminConversationNewMessage',
    [NotificationType.ADMIN_CONVERSATION_STATUS_CHANGED]: 'types.adminConversationStatusChanged',
    [NotificationType.ADMIN_CONVERSATION_CREATED]: 'types.adminConversationCreated',
  };

  return t(typeKeyMap[type]) || type;
}

/**
 * Helper function to get notification type description
 */
export function getNotificationTypeDescription(type: NotificationType, t: (key: string) => string): string {
  const descriptionKeyMap: Record<NotificationType, string> = {
    [NotificationType.FRIEND_REQUEST_RECEIVED]: 'descriptions.friendRequestReceived',
    [NotificationType.FRIEND_REQUEST_ACCEPTED]: 'descriptions.friendRequestAccepted',
    [NotificationType.FRIEND_REQUEST_DECLINED]: 'descriptions.friendRequestDeclined',
    [NotificationType.NEW_FOLLOWER]: 'descriptions.newFollower',
    [NotificationType.PROFILE_VIEWED]: 'descriptions.profileViewed',
    [NotificationType.SYSTEM_ANNOUNCEMENT]: 'descriptions.systemAnnouncement',
    [NotificationType.SECURITY_ALERT]: 'descriptions.securityAlert',
    [NotificationType.POST_LIKED]: 'descriptions.postLiked',
    [NotificationType.POST_COMMENTED]: 'descriptions.postCommented',
    [NotificationType.POST_SHARED]: 'descriptions.postShared',
    [NotificationType.POST_QUOTED]: 'descriptions.postQuoted',
    [NotificationType.COMMENT_LIKED]: 'descriptions.commentLiked',
    [NotificationType.USER_TAGGED]: 'descriptions.userTagged',
    [NotificationType.USER_MENTIONED]: 'descriptions.userMentioned',
    [NotificationType.POST_APPROVED]: 'descriptions.postApproved',
    [NotificationType.POST_REJECTED]: 'descriptions.postRejected',
    [NotificationType.POST_VISIBLE]: 'descriptions.postVisible',
    [NotificationType.BIO_PENDING_APPROVAL]: 'descriptions.bioPendingApproval',
    [NotificationType.BIO_APPROVED]: 'descriptions.bioApproved',
    [NotificationType.BIO_REJECTED]: 'descriptions.bioRejected',
    [NotificationType.PROFILE_REPORT_APPROVED]: 'descriptions.profileReportApproved',
    [NotificationType.PROFILE_REPORT_REJECTED]: 'descriptions.profileReportRejected',
    [NotificationType.PRIVATE_ALBUM_ACCESS_REQUESTED]: 'descriptions.privateAlbumAccessRequested',
    [NotificationType.PRIVATE_ALBUM_ACCESS_GRANTED]: 'descriptions.privateAlbumAccessGranted',
    [NotificationType.PRIVATE_ALBUM_ACCESS_REJECTED]: 'descriptions.privateAlbumAccessRejected',
    [NotificationType.PRIVATE_ALBUM_ACCESS_REVOKED]: 'descriptions.privateAlbumAccessRevoked',
    [NotificationType.ADMIN_CONVERSATION_NEW_MESSAGE]: 'descriptions.adminConversationNewMessage',
    [NotificationType.ADMIN_CONVERSATION_STATUS_CHANGED]: 'descriptions.adminConversationStatusChanged',
    [NotificationType.ADMIN_CONVERSATION_CREATED]: 'descriptions.adminConversationCreated',
  };

  return t(descriptionKeyMap[type]) || t('descriptions.default');
}

/**
 * Helper function to categorize notification types
 */
export function getNotificationCategories(t: (key: string) => string): Array<{
  name: string;
  types: NotificationType[];
}> {
  return [
    {
      name: t('categories.social'),
      types: [
        NotificationType.FRIEND_REQUEST_RECEIVED,
        NotificationType.FRIEND_REQUEST_ACCEPTED,
        NotificationType.NEW_FOLLOWER,
        NotificationType.PROFILE_VIEWED,
      ],
    },
    {
      name: t('categories.postsInteractions'),
      types: [
        NotificationType.POST_LIKED,
        NotificationType.POST_COMMENTED,
        NotificationType.POST_SHARED,
        NotificationType.POST_QUOTED,
        NotificationType.COMMENT_LIKED,
        NotificationType.USER_TAGGED,
        NotificationType.USER_MENTIONED,
      ],
    },
    {
      name: t('categories.systemSecurity'),
      types: [
        NotificationType.SYSTEM_ANNOUNCEMENT,
        NotificationType.SECURITY_ALERT,
      ],
    },
    {
      name: t('categories.albums'),
      types: [
        NotificationType.PRIVATE_ALBUM_ACCESS_REQUESTED,
        NotificationType.PRIVATE_ALBUM_ACCESS_GRANTED,
        NotificationType.PRIVATE_ALBUM_ACCESS_REJECTED,
        NotificationType.PRIVATE_ALBUM_ACCESS_REVOKED,
      ],
    },
    {
      name: t('categories.support'),
      types: [
        NotificationType.ADMIN_CONVERSATION_NEW_MESSAGE,
        NotificationType.ADMIN_CONVERSATION_STATUS_CHANGED,
        NotificationType.ADMIN_CONVERSATION_CREATED,
      ],
    },
  ];
}
