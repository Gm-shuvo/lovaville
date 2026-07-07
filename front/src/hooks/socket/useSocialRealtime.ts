'use client';

import { NotificationType } from '@/hooks/api/useNotificationApi';
import type { ReactionTypeDto } from '@app/common/dto/social';
import { NOTIFICATION_EVENT_PATTERNS, SOCIAL_EVENT_PATTERNS } from '@app/microservices';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect } from 'react';
import { BaseSocketContext } from './types';

// ============================================================================
// TYPE DEFINITIONS FOR SOCKET EVENT DATA
// ============================================================================

/**
 * Base interface for all social events
 */
interface BaseSocialEventData {
  userId: string;
  timestamp?: Date;
}

/**
 * Post reaction event data
 */
interface PostReactionEventData extends BaseSocialEventData {
  postId: string;
  reactionType: ReactionTypeDto;
  authorId: string;
  previousReactionType?: ReactionTypeDto;
}

/**
 * Comment reaction event data
 */
interface CommentReactionEventData extends BaseSocialEventData {
  commentId: string;
  postId: string;
  reactionType: ReactionTypeDto;
  previousReactionType?: ReactionTypeDto;
}

/**
 * Post event data
 */
interface PostEventData extends BaseSocialEventData {
  postId: string;
  authorId: string;
  content?: string;
  visibility?: string;
}

/**
 * Comment event data
 */
interface CommentEventData extends BaseSocialEventData {
  commentId: string;
  postId: string;
  authorId: string;
  content?: string;
  parentCommentId?: string;
}

/**
 * Moderation event data
 */
interface ModerationEventData extends BaseSocialEventData {
  contentId: string;
  contentType: 'post' | 'comment';
  authorId: string;
  decision?: string;
  confidence?: number;
  explanation?: string;
  reviewRequired?: boolean;
  error?: string;
}

/**
 * Notification event data for fallback handling
 */
interface SocialNotificationEventData {
  notification: {
    type: NotificationType;
    data?: {
      postId?: string;
      commentId?: string;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
}

/**
 * Manual invalidation methods returned by the hook
 */
interface SocialRealtimeActions {
  invalidatePost: (postId: string) => void;
  invalidateReactions: (postId: string) => void;
  invalidateComments: (postId: string) => void;
  invalidateFeed: () => void;
}

/**
 * Social Real-time Updates Hook
 *
 * Handles real-time invalidation of social queries based on socket events.
 * This hook specifically focuses on social interactions like reactions,
 * comments, and posts to provide immediate UI updates.
 */
export function useSocialRealtime(socketContext: BaseSocketContext): SocialRealtimeActions {
  const { socket, on, off } = socketContext;
  const queryClient = useQueryClient();

  // ============================================================================
  // QUERY INVALIDATION HELPERS
  // ============================================================================

  const invalidatePostQueries = useCallback((postId?: string) => {
    if (postId) {
      // Invalidate specific post reactions
      queryClient.invalidateQueries({ queryKey: ['social', 'post-reactions', postId] });
      // Invalidate specific post comments
      queryClient.invalidateQueries({ queryKey: ['social', 'comments', postId] });
    }

    // Always invalidate feed and user posts for reaction/comment count updates
    queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
    queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });
  }, [queryClient]);

  const invalidateReactionQueries = useCallback((postId?: string) => {
    if (postId) {
      // Invalidate specific post reactions for real-time reaction modal updates
      queryClient.invalidateQueries({ queryKey: ['social', 'post-reactions', postId] });
    }

    // Invalidate feed to show updated reaction counts and emojis
    queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
    queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });
  }, [queryClient]);

  const invalidateCommentQueries = useCallback((postId?: string) => {
    if (postId) {
      // Invalidate specific post comments for real-time comment updates
      queryClient.invalidateQueries({ queryKey: ['social', 'comments', postId] });
    }

    // Invalidate feed to show updated comment counts
    queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
    queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });
  }, [queryClient]);

    // ============================================================================
  // DIRECT SOCKET EVENT LISTENERS FOR REAL-TIME UPDATES
  // ============================================================================

  useEffect(() => {
    if (!socket) {
      console.log('⚠️ SOCKET: No socket connection available for social real-time');
      return;
    }

    console.log('🔌 SOCKET: Setting up social real-time event listeners', {
      socketId: socket.id,
      connected: socket.connected,
    });

    // ============================================================================
    // REACTION EVENT HANDLERS
    // ============================================================================

    const handlePostReactionAdded = (...args: unknown[]) => {
      const data = args[0] as PostReactionEventData;
      console.log('🎉 SOCKET EVENT: Post reaction added', data);
      console.log('📊 Invalidating queries for postId:', data.postId);
      invalidateReactionQueries(data.postId);
    };

    const handlePostReactionUpdated = (...args: unknown[]) => {
      const data = args[0] as PostReactionEventData;
      console.log('🔄 SOCKET EVENT: Post reaction updated', data);
      console.log('📊 Invalidating queries for postId:', data.postId);
      invalidateReactionQueries(data.postId);
    };

    const handlePostReactionRemoved = (...args: unknown[]) => {
      const data = args[0] as PostReactionEventData;
      console.log('❌ SOCKET EVENT: Post reaction removed', data);
      console.log('📊 Invalidating queries for postId:', data.postId);
      invalidateReactionQueries(data.postId);
    };

    const handleCommentReactionAdded = (...args: unknown[]) => {
      const data = args[0] as CommentReactionEventData;
      console.log('🔄 Real-time: Comment reaction added', data);
      if (data.postId) {
        invalidateCommentQueries(data.postId);
      }
    };

    const handleCommentReactionUpdated = (...args: unknown[]) => {
      const data = args[0] as CommentReactionEventData;
      console.log('🔄 Real-time: Comment reaction updated', data);
      if (data.postId) {
        invalidateCommentQueries(data.postId);
      }
    };

    const handleCommentReactionRemoved = (...args: unknown[]) => {
      const data = args[0] as CommentReactionEventData;
      console.log('🔄 Real-time: Comment reaction removed', data);
      if (data.postId) {
        invalidateCommentQueries(data.postId);
      }
    };

    // ============================================================================
    // POST & COMMENT EVENT HANDLERS
    // ============================================================================

    const handlePostCreated = (...args: unknown[]) => {
      const data = args[0] as PostEventData;
      console.log('🔄 Real-time: Post created', data);
      invalidatePostQueries();
    };

      const handleCommentCreated = (...args: unknown[]) => {
    const data = args[0] as CommentEventData;
    console.log('🔄 Real-time: Comment created', data);
    invalidateCommentQueries(data.postId);
  };

  // ============================================================================
  // MODERATION EVENT HANDLERS
  // ============================================================================

  const handleModerationStarted = (...args: unknown[]) => {
    const data = args[0] as ModerationEventData;
    console.log('🛡️ Real-time: Content moderation started', data);
    // You could show a "moderating..." indicator here
    // For now, we'll just log it
  };

  const handleContentApproved = (...args: unknown[]) => {
    const data = args[0] as ModerationEventData;
    // console.log('✅ Real-time: Content approved', data);

    // Show success message for approved content
    // if (typeof window !== 'undefined') {
    //   import('sonner').then(({ toast }) => {
    //     if (data.contentType === 'post') {
    //       toast.success('Post Published!', {
    //         description: 'Your post has been approved and is now visible to others.',
    //         duration: 5000,
    //       });
    //     } else {
    //       toast.success('Comment Published!', {
    //         description: 'Your comment has been approved and is now visible.',
    //         duration: 4000,
    //       });
    //     }
    //   });
    // }

    if (data.contentType === 'post') {
      invalidatePostQueries(data.contentId);
    } else if (data.contentType === 'comment') {
      // Need to find the post ID for comment invalidation
      // For now, invalidate all comments
      queryClient.invalidateQueries({ queryKey: ['social', 'comments'] });
    }
  };

  const handleContentRejected = (...args: unknown[]) => {
    const data = args[0] as ModerationEventData;
    // console.log('❌ Real-time: Content rejected', data);

    // // Show toast notification to user
    // if (typeof window !== 'undefined') {
    //   // Import toast dynamically to avoid SSR issues
    //   import('sonner').then(({ toast }) => {
    //     const contentTypeText = data.contentType === 'post' ? 'Post' : 'Comment';
    //     toast.error(`${contentTypeText} Not Published`, {
    //       description: data.explanation || 'Your content violated community guidelines and will not be visible to others.',
    //       duration: 12000,
    //       action: {
    //         label: 'Learn More',
    //         onClick: () => {
    //           // Navigate to the violation details page
    //           window.open(`/violated/${data.contentId}`, '_blank');
    //         },
    //       },
    //     });
    //   });
    // }

    if (data.contentType === 'post') {
      invalidatePostQueries(data.contentId);
    } else if (data.contentType === 'comment') {
      queryClient.invalidateQueries({ queryKey: ['social', 'comments'] });
    }
  };

  const handleContentFlagged = (...args: unknown[]) => {
    const data = args[0] as ModerationEventData;
    console.log('🚩 Real-time: Content flagged for review', data);

    // Show toast notification to user
    if (typeof window !== 'undefined') {
      // Import toast dynamically to avoid SSR issues
      import('sonner').then(({ toast }) => {
        const contentTypeText = data.contentType === 'post' ? 'Post' : 'Comment';
        toast.warning(`${contentTypeText} Under Review`, {
          description: data.explanation || 'Your content has been flagged for manual review and is temporarily hidden.',
          duration: 10000,
          action: {
            label: 'Learn More',
            onClick: () => {
              // Navigate to the violation details page
              window.open(`/violated/${data.contentId}`, '_blank');
            },
          },
        });
      });
    }

    if (data.contentType === 'post') {
      invalidatePostQueries(data.contentId);
    } else if (data.contentType === 'comment') {
      queryClient.invalidateQueries({ queryKey: ['social', 'comments'] });
    }
  };

  const handleModerationFailed = (...args: unknown[]) => {
    const data = args[0] as ModerationEventData;
    console.log('💥 Real-time: Content moderation failed', data);

    // Show toast notification to user
    if (typeof window !== 'undefined') {
      // Import toast dynamically to avoid SSR issues
      import('sonner').then(({ toast }) => {
        const contentTypeText = data.contentType === 'post' ? 'Post' : 'Comment';
        toast.error(`${contentTypeText} Review Failed`, {
          description: data.error || 'There was a technical issue reviewing your content. Please try posting again.',
          duration: 10000,
          action: {
            label: 'Try Again',
            onClick: () => {
              // Could trigger a retry or refresh
              window.location.reload();
            },
          },
        });
      });
    }

    if (data.contentType === 'post') {
      invalidatePostQueries(data.contentId);
    } else if (data.contentType === 'comment') {
      queryClient.invalidateQueries({ queryKey: ['social', 'comments'] });
    }
  };

    // ============================================================================
    // NOTIFICATION-BASED FALLBACK (for backwards compatibility)
    // ============================================================================

    const handleSocialNotification = (...args: unknown[]) => {
      const data = args[0] as SocialNotificationEventData;
      const notificationType = data.notification?.type;
      const notificationData = data.notification?.data;

      console.log('🔄 Social notification update:', { notificationType, notificationData });

      switch (notificationType) {
        case NotificationType.POST_LIKED:
        case NotificationType.COMMENT_LIKED:
          invalidateReactionQueries(notificationData?.postId);
          break;

        case NotificationType.POST_COMMENTED:
          invalidateCommentQueries(notificationData?.postId);
          break;

        case NotificationType.POST_SHARED:
        case NotificationType.POST_QUOTED:
          invalidatePostQueries(notificationData?.postId);
          break;

        default:
          // For any other social notifications, do a general invalidation
          if (notificationData?.postId) {
            invalidatePostQueries(notificationData.postId);
          }
          break;
      }
    };

    // ============================================================================
    // REGISTER EVENT LISTENERS
    // ============================================================================

    console.log('📝 SOCKET: Registering social event listeners', {
      events: [
        SOCIAL_EVENT_PATTERNS.POST_REACTION_ADDED,
        SOCIAL_EVENT_PATTERNS.POST_REACTION_UPDATED,
        SOCIAL_EVENT_PATTERNS.POST_REACTION_REMOVED,
        SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_ADDED,
        SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_UPDATED,
        SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_REMOVED,
        SOCIAL_EVENT_PATTERNS.POST_CREATED,
        SOCIAL_EVENT_PATTERNS.COMMENT_CREATED,
        SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_STARTED,
        SOCIAL_EVENT_PATTERNS.CONTENT_APPROVED,
        SOCIAL_EVENT_PATTERNS.CONTENT_REJECTED,
        SOCIAL_EVENT_PATTERNS.CONTENT_FLAGGED,
        SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_FAILED,
        NOTIFICATION_EVENT_PATTERNS.NEW_NOTIFICATION,
      ],
    });

    // Direct social events (primary)
    on(SOCIAL_EVENT_PATTERNS.POST_REACTION_ADDED, handlePostReactionAdded);
    on(SOCIAL_EVENT_PATTERNS.POST_REACTION_UPDATED, handlePostReactionUpdated);
    on(SOCIAL_EVENT_PATTERNS.POST_REACTION_REMOVED, handlePostReactionRemoved);
    on(SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_ADDED, handleCommentReactionAdded);
    on(SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_UPDATED, handleCommentReactionUpdated);
    on(SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_REMOVED, handleCommentReactionRemoved);
    on(SOCIAL_EVENT_PATTERNS.POST_CREATED, handlePostCreated);
    on(SOCIAL_EVENT_PATTERNS.COMMENT_CREATED, handleCommentCreated);

    // Moderation events
    on(SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_STARTED, handleModerationStarted);
    on(SOCIAL_EVENT_PATTERNS.CONTENT_APPROVED, handleContentApproved);
    on(SOCIAL_EVENT_PATTERNS.CONTENT_REJECTED, handleContentRejected);
    on(SOCIAL_EVENT_PATTERNS.CONTENT_FLAGGED, handleContentFlagged);
    on(SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_FAILED, handleModerationFailed);

    // Notification events (fallback)
    on(NOTIFICATION_EVENT_PATTERNS.NEW_NOTIFICATION, handleSocialNotification);

    return () => {
      // Cleanup direct social event listeners
      off(SOCIAL_EVENT_PATTERNS.POST_REACTION_ADDED);
      off(SOCIAL_EVENT_PATTERNS.POST_REACTION_UPDATED);
      off(SOCIAL_EVENT_PATTERNS.POST_REACTION_REMOVED);
      off(SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_ADDED);
      off(SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_UPDATED);
      off(SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_REMOVED);
      off(SOCIAL_EVENT_PATTERNS.POST_CREATED);
      off(SOCIAL_EVENT_PATTERNS.COMMENT_CREATED);

      // Cleanup moderation event listeners
      off(SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_STARTED);
      off(SOCIAL_EVENT_PATTERNS.CONTENT_APPROVED);
      off(SOCIAL_EVENT_PATTERNS.CONTENT_REJECTED);
      off(SOCIAL_EVENT_PATTERNS.CONTENT_FLAGGED);
      off(SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_FAILED);

      // Cleanup notification listener
      off(NOTIFICATION_EVENT_PATTERNS.NEW_NOTIFICATION);
    };
  }, [socket, on, off, invalidatePostQueries, invalidateReactionQueries, invalidateCommentQueries, queryClient]);

  // ============================================================================
  // MANUAL INVALIDATION METHODS (for optimistic updates)
  // ============================================================================

  const invalidatePost = useCallback((postId: string) => {
    invalidatePostQueries(postId);
  }, [invalidatePostQueries]);

  const invalidateReactions = useCallback((postId: string) => {
    invalidateReactionQueries(postId);
  }, [invalidateReactionQueries]);

  const invalidateComments = useCallback((postId: string) => {
    invalidateCommentQueries(postId);
  }, [invalidateCommentQueries]);

  const invalidateFeed = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
  }, [queryClient]);

  return {
    // Manual invalidation methods for optimistic updates
    invalidatePost,
    invalidateReactions,
    invalidateComments,
    invalidateFeed,
  };
}

/**
 * Type definition for the hook's return value
 */
export type SocialRealtimeHook = SocialRealtimeActions;

/**
 * Export types for use in other components
 */
export type {
  CommentEventData, CommentReactionEventData, ModerationEventData, PostEventData, PostReactionEventData, SocialNotificationEventData, SocialRealtimeActions
};
