'use client';

import { useMemo } from 'react';
import { BaseSocketContext, FrontendSocketHookReturn } from './socket/types';
import { useMessagingSocket } from './socket/useMessagingSocket';
import { useSocialRealtime } from './socket/useSocialRealtime';
import { useSocketConnection } from './socket/useSocketConnection';
import { useSocketEvents } from './socket/useSocketEvents';
import { useSocketNotifications } from './socket/useSocketNotifications';
import { useSocketPresence } from './socket/useSocketPresence';

// Re-export types for backward compatibility
export { UserActivityStatus } from '@app/common/client';
export type { NotificationData, UserPresenceData } from '@app/common/client';
export type { FrontendSocketHookReturn as SocketHookReturn } from './socket/types';

/**
 * Main Socket Hook - Feature-Based Architecture
 *
 * This is the main socket hook that orchestrates all feature-specific hooks:
 * - useSocketConnection: Core connection management and authentication
 * - useSocketPresence: User presence tracking and activity status
 * - useSocketNotifications: Real-time notification delivery and management
 * - useSocketEvents: Basic socket events for testing and debugging
 *
 * Benefits of this architecture:
 * - Separation of concerns: Each feature is isolated in its own hook
 * - Maintainability: Easy to modify or extend individual features
 * - Testability: Each feature hook can be tested independently
 * - Reusability: Feature hooks can be used independently if needed
 * - Scalability: New features can be added as separate hooks
 *
 * The main hook maintains the same public API as before for backward compatibility.
 */
export function useSocket(): FrontendSocketHookReturn {
  // ============================================================================
  // FEATURE HOOKS
  // ============================================================================

  // Core connection management
  const connectionHook = useSocketConnection();

  // STABILIZED: Create stable socket context to prevent infinite re-renders
  const stableSocketContext = useMemo((): BaseSocketContext => ({
    socket: connectionHook.socket,
    emit: connectionHook.emit,
    on: connectionHook.on,
    off: connectionHook.off,
    status: connectionHook.status
  }), [
    connectionHook.socket,
    connectionHook.emit,
    connectionHook.on,
    connectionHook.off,
    connectionHook.status
  ]);

  // Enhanced presence tracking with activity monitoring
  const presenceHook = useSocketPresence(stableSocketContext);

  // Real-time notifications
  const notificationsHook = useSocketNotifications(stableSocketContext);

  // Basic/testing events
  useSocketEvents(stableSocketContext);

  // Social real-time updates
  const socialRealtimeHook = useSocialRealtime(stableSocketContext);

  // Messaging real-time updates
  const messagingHook = useMessagingSocket(stableSocketContext);

  // ============================================================================
  // COMBINED INTERFACE
  // ============================================================================

  return {
    // Base socket context
    socket: connectionHook.socket,
    status: connectionHook.status,
    emit: connectionHook.emit,
    on: connectionHook.on,
    off: connectionHook.off,

    // Connection management
    connect: connectionHook.connect,
    disconnect: connectionHook.disconnect,

    // Enhanced presence state and actions (memoized to prevent infinite re-renders)
    presence: useMemo(() => ({
      myPresence: presenceHook.myPresence,
      friendsPresence: presenceHook.friendsPresence,
      onlineUsers: presenceHook.onlineUsers,
    }), [presenceHook.myPresence, presenceHook.friendsPresence, presenceHook.onlineUsers]),
    updateActivityStatus: presenceHook.updateActivityStatus,
    getMyPresence: presenceHook.getMyPresence,
    getFriendsPresence: presenceHook.getFriendsPresence,
    getOnlineUsers: presenceHook.getOnlineUsers,
    updateOnlineStatusVisibility: presenceHook.updateOnlineStatusVisibility,

    // Activity tracking state
    activityState: presenceHook.activityState,



    // Notification state and actions (memoized to prevent infinite re-renders)
    notifications: useMemo(() => ({
      latestNotification: notificationsHook.latestNotification,
      lastUpdate: notificationsHook.lastUpdate,
    }), [notificationsHook.latestNotification, notificationsHook.lastUpdate]),
    requestUnreadCount: notificationsHook.requestUnreadCount,
    markNotificationRead: notificationsHook.markNotificationRead,

    // Social real-time updates
    social: {
      invalidatePost: socialRealtimeHook.invalidatePost,
      invalidateReactions: socialRealtimeHook.invalidateReactions,
      invalidateComments: socialRealtimeHook.invalidateComments,
      invalidateFeed: socialRealtimeHook.invalidateFeed,
    },

    // Messaging real-time updates
    messaging: {
      joinConversation: messagingHook.joinConversation,
      leaveConversation: messagingHook.leaveConversation,
      startTyping: messagingHook.startTyping,
      stopTyping: messagingHook.stopTyping,
      typingUsers: messagingHook.typingUsers,
      getTypingUsersForConversation: messagingHook.getTypingUsersForConversation,
    },
  };
}
