import { NotificationData, NotificationType } from '@/hooks/api/useNotificationApi';

export function getTranslatedNotification(
  notification: NotificationData,
  t: (key: string, params?: Record<string, string | number>) => string
): { title: string; message: string } {
  const data = notification.data as Record<string, unknown> | undefined;

  const getString = (key: string): string => {
    const value = data?.[key];
    return typeof value === 'string' ? value : '';
  };

  switch (notification.type) {
    case NotificationType.FRIEND_REQUEST_RECEIVED: {
      const requesterName = getString('requesterName');
      return {
        title: t('notifications.types.friendRequestReceived'),
        message: requesterName
          ? t('notifications.messages.friendRequestReceived', { name: requesterName })
          : t('notifications.messages.friendRequestReceivedGeneric')
      };
    }

    case NotificationType.FRIEND_REQUEST_ACCEPTED: {
      const accepterName = getString('accepterName');
      return {
        title: t('notifications.types.friendRequestAccepted'),
        message: accepterName
          ? t('notifications.messages.friendRequestAccepted', { name: accepterName })
          : t('notifications.messages.friendRequestAcceptedGeneric')
      };
    }

    case NotificationType.FRIEND_REQUEST_DECLINED: {
      const declinerName = getString('declinerName');
      return {
        title: t('notifications.types.friendRequestDeclined'),
        message: declinerName
          ? t('notifications.messages.friendRequestDeclined', { name: declinerName })
          : t('notifications.messages.friendRequestDeclinedGeneric')
      };
    }

    case NotificationType.NEW_FOLLOWER: {
      const followerName = getString('followerName');
      return {
        title: t('notifications.types.newFollower'),
        message: followerName
          ? t('notifications.messages.newFollower', { name: followerName })
          : t('notifications.messages.newFollowerGeneric')
      };
    }

    case NotificationType.PROFILE_VIEWED: {
      const viewerName = getString('viewerName');
      return {
        title: t('notifications.types.profileViewed'),
        message: viewerName
          ? t('notifications.messages.profileViewed', { name: viewerName })
          : t('notifications.messages.profileViewedGeneric')
      };
    }

    case NotificationType.WINK_RECEIVED: {
      const senderName = getString('senderName');
      return {
        title: t('notifications.types.winkReceived'),
        message: senderName
          ? t('notifications.messages.winkReceived', { name: senderName })
          : t('notifications.messages.winkReceivedGeneric')
      };
    }

    case NotificationType.SYSTEM_ANNOUNCEMENT: {
      const title = getString('title') || t('notifications.types.systemAnnouncement');
      const message = getString('message') || t('notifications.messages.systemAnnouncementGeneric');
      return { title, message };
    }

    case NotificationType.SECURITY_ALERT: {
      const alertType = getString('alertType');
      return {
        title: t('notifications.types.securityAlert'),
        message: alertType
          ? t('notifications.messages.securityAlert', { type: alertType })
          : t('notifications.messages.securityAlertGeneric')
      };
    }

    case NotificationType.POST_LIKED: {
      const likerName = getString('likerName');
      return {
        title: t('notifications.types.postLiked'),
        message: likerName
          ? t('notifications.messages.postLiked', { name: likerName })
          : t('notifications.messages.postLikedGeneric')
      };
    }

    case NotificationType.POST_COMMENTED: {
      const commenterName = getString('commenterName');
      return {
        title: t('notifications.types.postCommented'),
        message: commenterName
          ? t('notifications.messages.postCommented', { name: commenterName })
          : t('notifications.messages.postCommentedGeneric')
      };
    }

    case NotificationType.POST_SHARED: {
      const sharerName = getString('sharerName');
      return {
        title: t('notifications.types.postShared'),
        message: sharerName
          ? t('notifications.messages.postShared', { name: sharerName })
          : t('notifications.messages.postSharedGeneric')
      };
    }

    case NotificationType.POST_QUOTED: {
      const quoterName = getString('quoterName');
      return {
        title: t('notifications.types.postQuoted'),
        message: quoterName
          ? t('notifications.messages.postQuoted', { name: quoterName })
          : t('notifications.messages.postQuotedGeneric')
      };
    }

    case NotificationType.COMMENT_LIKED: {
      const likerName = getString('likerName');
      return {
        title: t('notifications.types.commentLiked'),
        message: likerName
          ? t('notifications.messages.commentLiked', { name: likerName })
          : t('notifications.messages.commentLikedGeneric')
      };
    }

    case NotificationType.USER_TAGGED: {
      const taggerName = getString('taggerName');
      return {
        title: t('notifications.types.userTagged'),
        message: taggerName
          ? t('notifications.messages.userTagged', { name: taggerName })
          : t('notifications.messages.userTaggedGeneric')
      };
    }

    case NotificationType.USER_MENTIONED: {
      const mentionerName = getString('mentionerName');
      return {
        title: t('notifications.types.userMentioned'),
        message: mentionerName
          ? t('notifications.messages.userMentioned', { name: mentionerName })
          : t('notifications.messages.userMentionedGeneric')
      };
    }

    case NotificationType.POST_APPROVED:
      return {
        title: t('notifications.types.postApproved'),
        message: t('notifications.messages.postApproved')
      };

    case NotificationType.POST_REJECTED: {
      const reason = getString('reason');
      return {
        title: t('notifications.types.postRejected'),
        message: reason
          ? t('notifications.messages.postRejected', { reason })
          : t('notifications.messages.postRejectedGeneric')
      };
    }

    case NotificationType.POST_VISIBLE:
      return {
        title: t('notifications.types.postVisible'),
        message: t('notifications.messages.postVisible')
      };

    case NotificationType.BIO_PENDING_APPROVAL:
      return {
        title: t('notifications.types.bioPending'),
        message: t('notifications.messages.bioPending')
      };

    case NotificationType.BIO_APPROVED:
      return {
        title: t('notifications.types.bioApproved'),
        message: t('notifications.messages.bioApproved')
      };

    case NotificationType.BIO_REJECTED: {
      const reason = getString('reason');
      return {
        title: t('notifications.types.bioRejected'),
        message: reason
          ? t('notifications.messages.bioRejected', { reason })
          : t('notifications.messages.bioRejectedGeneric')
      };
    }

    case NotificationType.PROFILE_REPORT_APPROVED:
      return {
        title: t('notifications.types.reportApproved'),
        message: t('notifications.messages.reportApproved')
      };

    case NotificationType.PROFILE_REPORT_REJECTED:
      return {
        title: t('notifications.types.reportRejected'),
        message: t('notifications.messages.reportRejected')
      };

    case NotificationType.PRIVATE_ALBUM_ACCESS_REQUESTED: {
      const requesterName = getString('requesterName');
      return {
        title: t('notifications.types.albumAccessRequested'),
        message: requesterName
          ? t('notifications.messages.albumAccessRequested', { name: requesterName })
          : t('notifications.messages.albumAccessRequestedGeneric')
      };
    }

    case NotificationType.PRIVATE_ALBUM_ACCESS_GRANTED: {
      const granterName = getString('granterName');
      return {
        title: t('notifications.types.albumAccessGranted'),
        message: granterName
          ? t('notifications.messages.albumAccessGranted', { name: granterName })
          : t('notifications.messages.albumAccessGrantedGeneric')
      };
    }

    case NotificationType.PRIVATE_ALBUM_ACCESS_REJECTED: {
      const granterName = getString('granterName');
      return {
        title: t('notifications.types.albumAccessRejected'),
        message: granterName
          ? t('notifications.messages.albumAccessRejected', { name: granterName })
          : t('notifications.messages.albumAccessRejectedGeneric')
      };
    }

    case NotificationType.PRIVATE_ALBUM_ACCESS_REVOKED: {
      const revokerName = getString('revokerName');
      return {
        title: t('notifications.types.albumAccessRevoked'),
        message: revokerName
          ? t('notifications.messages.albumAccessRevoked', { name: revokerName })
          : t('notifications.messages.albumAccessRevokedGeneric')
      };
    }

    case NotificationType.ADMIN_CONVERSATION_NEW_MESSAGE: {
      const adminName = getString('adminName');
      return {
        title: t('notifications.types.adminReply'),
        message: adminName
          ? t('notifications.messages.adminReply', { name: adminName })
          : t('notifications.messages.adminReplyGeneric')
      };
    }

    case NotificationType.ADMIN_CONVERSATION_STATUS_CHANGED: {
      const status = getString('status');
      return {
        title: t('notifications.types.supportStatusChanged'),
        message: status
          ? t('notifications.messages.supportStatusChanged', { status })
          : t('notifications.messages.supportStatusChangedGeneric')
      };
    }

    case NotificationType.ADMIN_CONVERSATION_CREATED:
      return {
        title: t('notifications.types.newSupportRequest'),
        message: t('notifications.messages.newSupportRequest')
      };

    case NotificationType.IDENTITY_VERIFIED:
      return {
        title: t('notifications.types.identityVerified'),
        message: t('notifications.messages.identityVerified')
      };

    case NotificationType.IDENTITY_REJECTED:
      return {
        title: t('notifications.types.identityRejected'),
        message: t('notifications.messages.identityRejected')
      };

    case NotificationType.IDENTITY_REQUIRES_INPUT:
      return {
        title: t('notifications.types.identityRequiresInput'),
        message: t('notifications.messages.identityRequiresInput')
      };

    case NotificationType.IDENTITY_CANCELED:
      return {
        title: t('notifications.types.identityCanceled'),
        message: t('notifications.messages.identityCanceled')
      };

    default:
      return {
        title: notification.title,
        message: notification.message
      };
  }
}

export function getNotificationTypeLabel(
  type: NotificationType,
  t: (key: string) => string
): string {
  const typeMap: Record<NotificationType, string> = {
    [NotificationType.FRIEND_REQUEST_RECEIVED]: 'notifications.types.friendRequestReceived',
    [NotificationType.FRIEND_REQUEST_ACCEPTED]: 'notifications.types.friendRequestAccepted',
    [NotificationType.FRIEND_REQUEST_DECLINED]: 'notifications.types.friendRequestDeclined',
    [NotificationType.NEW_FOLLOWER]: 'notifications.types.newFollower',
    [NotificationType.PROFILE_VIEWED]: 'notifications.types.profileViewed',
    [NotificationType.WINK_RECEIVED]: 'notifications.types.winkReceived',
    [NotificationType.SYSTEM_ANNOUNCEMENT]: 'notifications.types.systemAnnouncement',
    [NotificationType.SECURITY_ALERT]: 'notifications.types.securityAlert',
    [NotificationType.POST_LIKED]: 'notifications.types.postLiked',
    [NotificationType.POST_COMMENTED]: 'notifications.types.postCommented',
    [NotificationType.POST_SHARED]: 'notifications.types.postShared',
    [NotificationType.POST_QUOTED]: 'notifications.types.postQuoted',
    [NotificationType.COMMENT_LIKED]: 'notifications.types.commentLiked',
    [NotificationType.USER_TAGGED]: 'notifications.types.userTagged',
    [NotificationType.USER_MENTIONED]: 'notifications.types.userMentioned',
    [NotificationType.POST_APPROVED]: 'notifications.types.postApproved',
    [NotificationType.POST_REJECTED]: 'notifications.types.postRejected',
    [NotificationType.POST_VISIBLE]: 'notifications.types.postVisible',
    [NotificationType.BIO_PENDING_APPROVAL]: 'notifications.types.bioPending',
    [NotificationType.BIO_APPROVED]: 'notifications.types.bioApproved',
    [NotificationType.BIO_REJECTED]: 'notifications.types.bioRejected',
    [NotificationType.PROFILE_REPORT_APPROVED]: 'notifications.types.reportApproved',
    [NotificationType.PROFILE_REPORT_REJECTED]: 'notifications.types.reportRejected',
    [NotificationType.PRIVATE_ALBUM_ACCESS_REQUESTED]: 'notifications.types.albumAccessRequested',
    [NotificationType.PRIVATE_ALBUM_ACCESS_GRANTED]: 'notifications.types.albumAccessGranted',
    [NotificationType.PRIVATE_ALBUM_ACCESS_REJECTED]: 'notifications.types.albumAccessRejected',
    [NotificationType.PRIVATE_ALBUM_ACCESS_REVOKED]: 'notifications.types.albumAccessRevoked',
    [NotificationType.ADMIN_CONVERSATION_NEW_MESSAGE]: 'notifications.types.adminReply',
    [NotificationType.ADMIN_CONVERSATION_STATUS_CHANGED]: 'notifications.types.supportStatusChanged',
    [NotificationType.ADMIN_CONVERSATION_CREATED]: 'notifications.types.newSupportRequest',
    [NotificationType.IDENTITY_VERIFIED]: 'notifications.types.identityVerified',
    [NotificationType.IDENTITY_REJECTED]: 'notifications.types.identityRejected',
    [NotificationType.IDENTITY_REQUIRES_INPUT]: 'notifications.types.identityRequiresInput',
    [NotificationType.IDENTITY_CANCELED]: 'notifications.types.identityCanceled',
  };

  return t(typeMap[type] || 'notifications.types.systemAnnouncement');
}
