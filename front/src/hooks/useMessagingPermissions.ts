'use client';

import { useProfileByUserId, useMyProfile } from '@/hooks/api/useProfileApi';
import { useAuth } from '@/hooks/useAuth';
import { MessagePermission } from '@app/common/client';
import { useMemo } from 'react';

export interface MessagingPermissionResult {
  canMessage: boolean;
  reason?: string;
  isLoading: boolean;
}

export function useMessagingPermissions(targetUserId: string): MessagingPermissionResult {
  const { userId: currentUserId } = useAuth();

  const { data: targetProfile, isLoading: targetProfileLoading } = useProfileByUserId(
    targetUserId,
    !!targetUserId && targetUserId !== currentUserId
  );

  const { data: currentUserProfile, isLoading: currentProfileLoading } = useMyProfile();

  const result = useMemo((): MessagingPermissionResult => {
    if (targetUserId === currentUserId) {
      return {
        canMessage: false,
        reason: 'cannotSendToSelf',
        isLoading: false,
      };
    }

    if (targetProfileLoading || currentProfileLoading) {
      return {
        canMessage: false,
        isLoading: true,
      };
    }

    if (!targetProfile) {
      return {
        canMessage: false,
        reason: 'userProfileNotFound',
        isLoading: false,
      };
    }

    const { allowMessagesFrom } = targetProfile;

    if (allowMessagesFrom?.includes(MessagePermission.NONE)) {
      return {
        canMessage: false,
        reason: 'userDoesNotAcceptMessages',
        isLoading: false,
      };
    }

    if (allowMessagesFrom?.includes(MessagePermission.EVERYONE)) {
      return {
        canMessage: true,
        isLoading: false,
      };
    }

    if (!currentUserProfile?.genderIdentity) {
      return {
        canMessage: false,
        reason: 'incompleteProfile',
        isLoading: false,
      };
    }

    if (allowMessagesFrom?.some(permission => String(permission) === String(currentUserProfile.genderIdentity))) {
      return {
        canMessage: true,
        isLoading: false,
      };
    }

    return {
      canMessage: false,
      reason: 'genderIdentityRestriction',
      isLoading: false,
    };
  }, [targetUserId, currentUserId, targetProfile, currentUserProfile, targetProfileLoading, currentProfileLoading]);

  return result;
}

export function useMessagingPermissionsMultiple(userIds: string[]): Record<string, MessagingPermissionResult> {
  const { userId: currentUserId } = useAuth();
  const { data: currentUserProfile, isLoading: currentProfileLoading } = useMyProfile();

  const profileQueries = userIds.map(userId =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useProfileByUserId(userId, !!userId && userId !== currentUserId)
  );

  const results = useMemo((): Record<string, MessagingPermissionResult> => {
    const permissions: Record<string, MessagingPermissionResult> = {};

    userIds.forEach((userId, index) => {
      const profileQuery = profileQueries[index];

      if (userId === currentUserId) {
        permissions[userId] = {
          canMessage: false,
          reason: 'cannotSendToSelf',
          isLoading: false,
        };
        return;
      }

      if (profileQuery.isLoading || currentProfileLoading) {
        permissions[userId] = {
          canMessage: false,
          isLoading: true,
        };
        return;
      }

      if (!profileQuery.data) {
        permissions[userId] = {
          canMessage: false,
          reason: 'userProfileNotFound',
          isLoading: false,
        };
        return;
      }

      const { allowMessagesFrom } = profileQuery.data;

      if (allowMessagesFrom?.includes(MessagePermission.NONE)) {
        permissions[userId] = {
          canMessage: false,
          reason: 'userDoesNotAcceptMessages',
          isLoading: false,
        };
        return;
      }

      if (allowMessagesFrom?.includes(MessagePermission.EVERYONE)) {
        permissions[userId] = {
          canMessage: true,
          isLoading: false,
        };
        return;
      }

      if (!currentUserProfile?.genderIdentity) {
        permissions[userId] = {
          canMessage: false,
          reason: 'incompleteProfile',
          isLoading: false,
        };
        return;
      }

      if (allowMessagesFrom?.some(permission => String(permission) === String(currentUserProfile.genderIdentity))) {
        permissions[userId] = {
          canMessage: true,
          isLoading: false,
        };
        return;
      }

      permissions[userId] = {
        canMessage: false,
        reason: 'genderIdentityRestriction',
        isLoading: false,
      };
    });

    return permissions;
  }, [userIds, currentUserId, profileQueries, currentUserProfile, currentProfileLoading]);

  return results;
}
