'use client';

import {
    PresenceActions,
    PresenceState,
    UserActivityStatus,
    UserPresenceData,
    UserPresenceStatus,
} from '@app/common/client';
import {
    CONNECTION_EVENT_PATTERNS,
    PRESENCE_EVENT_PATTERNS,
} from '@app/microservices';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useActivityTracker } from '../useActivityTracker';
import { BaseSocketContext } from './types';

/**
 * Enhanced Socket Presence Hook with Activity Tracking
 *
 * This hook integrates comprehensive activity tracking with socket presence:
 * - Automatic status changes based on user activity
 * - Smart debouncing for status transitions
 * - Browser event handling (close, tab switch)

 * - Real-time friend presence monitoring
 */
export function useSocketPresence(
  socketContext: BaseSocketContext,
): PresenceState &
  PresenceActions & {
    activityState: ReturnType<typeof useActivityTracker>;

  } {
  const { socket, emit, on, off } = socketContext;

  const [presence, setPresence] = useState<PresenceState>({
    myPresence: null,
    friendsPresence: [] as UserPresenceData[],
    onlineUsers: [],
  });



  // Track previous activity status to prevent unnecessary emissions
  const previousActivityStatusRef = useRef<UserActivityStatus | null>(null);

  // Activity tracker with optimized presence callbacks
  const activityState = useActivityTracker(
    {
      idleTimeout: 2 * 60 * 1000, // 2 minutes buffer before idle
      awayTimeout: 10 * 60 * 1000, // 10 minutes total before away
      debounceOnline: 0, // Instant online
      debounceIdle: 1 * 60 * 1000, // 1 minute to avoid flicker
      debounceAway: 2 * 60 * 1000, // 2 minutes to avoid flicker
    },
    // OPTIMIZED: Status change callback with state checking
    (status: 'online' | 'idle' | 'away' | 'offline') => {
      // Only emit if socket is connected
      if (!socket?.connected) {
        console.log(
          `🔌 Socket not connected, skipping status change: ${status}`,
        );
        return;
      }

      let newActivityStatus: UserActivityStatus;
      switch (status) {
        case 'online':
          newActivityStatus = UserActivityStatus.ACTIVE;
          break;
        case 'idle':
          newActivityStatus = UserActivityStatus.IDLE;
          break;
        case 'away':
          newActivityStatus = UserActivityStatus.AWAY;
          break;
        case 'offline':
          console.log('🚪 User went offline - immediate disconnect');
          // For offline, actively disconnect the socket connection
          socket.disconnect();
          return;
      }

      // OPTIMIZATION: Only emit if status actually changed
      if (previousActivityStatusRef.current !== newActivityStatus) {
        console.log(
          `📤 Emitting activity status change: ${previousActivityStatusRef.current} → ${newActivityStatus}`,
        );
        previousActivityStatusRef.current = newActivityStatus;
        emit(PRESENCE_EVENT_PATTERNS.UPDATE_ACTIVITY_STATUS, {
          activityStatus: newActivityStatus,
        });
      } else {
        console.log(
          `🔄 Activity status unchanged (${newActivityStatus}), skipping emission`,
        );
      }
    },
  );

  // ============================================================================
  // PRESENCE ACTION METHODS
  // ============================================================================

  const updateActivityStatus = useCallback(
    (activityStatus: UserActivityStatus) => {
      // OPTIMIZATION: Only emit if status actually changed
      if (previousActivityStatusRef.current !== activityStatus) {
        console.log(
          `📤 Manual activity status change: ${previousActivityStatusRef.current} → ${activityStatus}`,
        );
        previousActivityStatusRef.current = activityStatus;
        emit(PRESENCE_EVENT_PATTERNS.UPDATE_ACTIVITY_STATUS, {
          activityStatus,
        });
      } else {
        console.log(
          `🔄 Manual activity status unchanged (${activityStatus}), skipping emission`,
        );
      }
    },
    [emit],
  );

  const getMyPresence = useCallback(() => {
    emit(PRESENCE_EVENT_PATTERNS.GET_MY_PRESENCE);
  }, [emit]);

  const getFriendsPresence = useCallback(() => {
    emit(PRESENCE_EVENT_PATTERNS.GET_FRIENDS_PRESENCE);
  }, [emit]);

  const getOnlineUsers = useCallback(() => {
    console.log(
      '📤 REQUESTING online users from server via get_online_users event',
    );
    emit(PRESENCE_EVENT_PATTERNS.GET_ONLINE_USERS);
  }, [emit]);

  const updateOnlineStatusVisibility = useCallback(
    (showOnlineStatus: boolean) => {
      emit(PRESENCE_EVENT_PATTERNS.UPDATE_ONLINE_STATUS_VISIBILITY, {
        showOnlineStatus,
      });
    },
    [emit],
  );



  // ============================================================================
  // SOCKET EVENT LISTENERS
  // ============================================================================

  useEffect(() => {
    if (!socket) return;

    // ============================================================================
    // MY PRESENCE EVENTS
    // ============================================================================

    const handleMyPresence = (data: { presence: UserPresenceData }) => {
      console.log('👤 My presence:', data);
      setPresence(prev => ({
        ...prev,
        myPresence: data.presence,
      }));
    };

    const handleActivityStatusUpdated = (data: {
      activityStatus: UserActivityStatus;
    }) => {
      // console.log('🔄 Activity status updated:', data);
      setPresence(prev => ({
        ...prev,
        myPresence: prev.myPresence
          ? {
              ...prev.myPresence,
              activityStatus: data.activityStatus,
              lastActiveAt: new Date().toISOString(),
            }
          : null,
      }));
    };

    const handleOnlineStatusVisibilityUpdated = (data: {
      showOnlineStatus: boolean;
    }) => {
      console.log('🔒 Online status visibility updated:', data);
      setPresence(prev => ({
        ...prev,
        myPresence: prev.myPresence
          ? {
              ...prev.myPresence,
              showOnlineStatus: data.showOnlineStatus,
            }
          : null,
      }));
    };

    // ============================================================================
    // FRIENDS PRESENCE EVENTS
    // ============================================================================

    const handleFriendsPresence = (data: { friends: UserPresenceData[] }) => {
      console.log('👥 Friends presence updated:', data);

      setPresence(prev => ({
        ...prev,
        friendsPresence: data.friends, // Backend already sends an array
      }));
    };

    const handleUserOnline = (data: {
      userId: string;
      email: string;
      activityStatus: UserActivityStatus;
      lastActiveAt: string;
    }) => {
      console.log('💚 Friend came online:', data);
      setPresence(prev => {
        const existingFriendIndex = prev.friendsPresence.findIndex(
          friend => friend.userId === data.userId,
        );

        if (existingFriendIndex !== -1) {
          // Update existing friend
          const updatedFriends = [...prev.friendsPresence];
          updatedFriends[existingFriendIndex] = {
            ...updatedFriends[existingFriendIndex],
            status: UserPresenceStatus.ONLINE,
            activityStatus: data.activityStatus,
            lastActiveAt: data.lastActiveAt,
          };
          return {
            ...prev,
            friendsPresence: updatedFriends,
          };
        } else {
          // Add new friend
          return {
            ...prev,
            friendsPresence: [
              ...prev.friendsPresence,
              {
                userId: data.userId,
                email: data.email,
                socketId: '',
                status: UserPresenceStatus.ONLINE,
                activityStatus: data.activityStatus,
                lastActiveAt: data.lastActiveAt,
                showOnlineStatus: true,
              },
            ],
          };
        }
      });
    };

    const handleUserOffline = (data: {
      userId: string;
      email: string;
      lastActiveAt: string;
    }) => {
      console.log('💔 Friend went offline:', data);
      setPresence(prev => {
        const existingFriendIndex = prev.friendsPresence.findIndex(
          friend => friend.userId === data.userId,
        );

        if (existingFriendIndex !== -1) {
          // Update existing friend
          const updatedFriends = [...prev.friendsPresence];
          updatedFriends[existingFriendIndex] = {
            ...updatedFriends[existingFriendIndex],
            status: UserPresenceStatus.OFFLINE,
            activityStatus: UserActivityStatus.AWAY,
            lastActiveAt: data.lastActiveAt,
            disconnectedAt: new Date().toISOString(),
          };
          return {
            ...prev,
            friendsPresence: updatedFriends,
          };
        }

        // If friend not found, no need to update
        return prev;
      });
    };

    // ============================================================================
    // ONLINE USERS EVENTS
    // ============================================================================

    const handleOnlineUsers = (data: {
      users: UserPresenceData[];
      totalCount?: number;
    }) => {
      console.log('🌐 Online users updated:', data);
      console.log(
        `🌐 Received ${data.users.length} users, totalCount: ${data.totalCount || 'not provided'}`,
      );
      data.users.forEach(user => {
        console.log(
          `🌐 User: ${user.email}, status: ${user.status}, showOnlineStatus: ${user.showOnlineStatus}`,
        );
      });
      setPresence(prev => ({
        ...prev,
        onlineUsers: data.users,
      }));
    };

    // ============================================================================
    // CONNECTION STATUS EVENTS
    // ============================================================================

    const handleConnectionEstablished = (data: {
      user?: { email: string; id: string };
    }) => {
      console.log('🎉 Connection established:', data);
      if (data.user) {
        console.log(
          `👤 Authenticated as: ${data.user.email} (ID: ${data.user.id})`,
        );
        // OPTIMIZATION: Don't emit status automatically
        // The activity tracker will handle status changes based on user activity
        // Server should automatically set user as online when connection is established
      }
    };

    const handleUserConnected = (data: unknown) => {
      console.log('👋 User connected:', data);
    };

    const handleUserDisconnected = (data: unknown) => {
      console.log('👋 User disconnected:', data);
    };



    // ============================================================================
    // PRESENCE CHANGE EVENTS
    // ============================================================================

    const handlePresenceChanged = (data: {
      userId: string;
      email: string;
      status: UserPresenceStatus;
      activityStatus: UserActivityStatus;
      lastActiveAt: string;
    }) => {
      console.log('🔄 Friend presence changed:', data);

      // Update friends presence if this user is in the friends list
      setPresence(prev => ({
        ...prev,
        friendsPresence: prev.friendsPresence.map(friend =>
          friend.userId === data.userId
            ? {
                ...friend,
                status: data.status,
                activityStatus: data.activityStatus,
                lastActiveAt: data.lastActiveAt,
              }
            : friend
        ),
        // Also update online users if this user is in that list
        onlineUsers: prev.onlineUsers.map(user =>
          user.userId === data.userId
            ? {
                ...user,
                status: data.status,
                activityStatus: data.activityStatus,
                lastActiveAt: data.lastActiveAt,
              }
            : user
        ),
      }));
    };

    // ============================================================================
    // REGISTER EVENT LISTENERS
    // ============================================================================

    on(PRESENCE_EVENT_PATTERNS.MY_PRESENCE, (...args) =>
      handleMyPresence(args[0] as { presence: UserPresenceData }),
    );
    on(PRESENCE_EVENT_PATTERNS.ACTIVITY_STATUS_UPDATED, (...args) =>
      handleActivityStatusUpdated(
        args[0] as { activityStatus: UserActivityStatus },
      ),
    );
    on(PRESENCE_EVENT_PATTERNS.ONLINE_STATUS_VISIBILITY_UPDATED, (...args) =>
      handleOnlineStatusVisibilityUpdated(
        args[0] as { showOnlineStatus: boolean },
      ),
    );
    on(PRESENCE_EVENT_PATTERNS.FRIENDS_PRESENCE, (...args) =>
      handleFriendsPresence(args[0] as { friends: UserPresenceData[] }),
    );
    on(PRESENCE_EVENT_PATTERNS.USER_ONLINE, (...args) =>
      handleUserOnline(
        args[0] as {
          userId: string;
          email: string;
          activityStatus: UserActivityStatus;
          lastActiveAt: string;
        },
      ),
    );
    on(PRESENCE_EVENT_PATTERNS.USER_OFFLINE, (...args) =>
      handleUserOffline(
        args[0] as { userId: string; email: string; lastActiveAt: string },
      ),
    );
    on(PRESENCE_EVENT_PATTERNS.ONLINE_USERS, (...args) =>
      handleOnlineUsers(args[0] as { users: UserPresenceData[] }),
    );
    on(CONNECTION_EVENT_PATTERNS.CONNECTION_ESTABLISHED, (...args) =>
      handleConnectionEstablished(
        args[0] as { user?: { email: string; id: string } },
      ),
    );
    on(CONNECTION_EVENT_PATTERNS.USER_CONNECTED, (...args) =>
      handleUserConnected(args[0]),
    );
    on(CONNECTION_EVENT_PATTERNS.USER_DISCONNECTED, (...args) =>
      handleUserDisconnected(args[0]),
    );

    on(PRESENCE_EVENT_PATTERNS.PRESENCE_CHANGED, (...args) =>
      handlePresenceChanged(
        args[0] as {
          userId: string;
          email: string;
          status: UserPresenceStatus;
          activityStatus: UserActivityStatus;
          lastActiveAt: string;
        },
      ),
    );

    // ============================================================================
    // CLEANUP EVENT LISTENERS
    // ============================================================================

    return () => {
      off(PRESENCE_EVENT_PATTERNS.MY_PRESENCE);
      off(PRESENCE_EVENT_PATTERNS.ACTIVITY_STATUS_UPDATED);
      off(PRESENCE_EVENT_PATTERNS.ONLINE_STATUS_VISIBILITY_UPDATED);
      off(PRESENCE_EVENT_PATTERNS.FRIENDS_PRESENCE);
      off(PRESENCE_EVENT_PATTERNS.USER_ONLINE);
      off(PRESENCE_EVENT_PATTERNS.USER_OFFLINE);
      off(PRESENCE_EVENT_PATTERNS.ONLINE_USERS);
      off(CONNECTION_EVENT_PATTERNS.CONNECTION_ESTABLISHED);
      off(CONNECTION_EVENT_PATTERNS.USER_CONNECTED);
      off(CONNECTION_EVENT_PATTERNS.USER_DISCONNECTED);

      off(PRESENCE_EVENT_PATTERNS.PRESENCE_CHANGED);
    };
  }, [socket, on, off, emit]);

  // ============================================================================
  // SERVER-PUSH ARCHITECTURE ONLY
  // ============================================================================

  // OPTIMIZATION: Removed auto-requests on connection
  // The server should automatically push presence updates when users connect/disconnect
  // This eliminates unnecessary round-trips and prevents request spam on reconnections
  useEffect(() => {
    if (socket?.connected) {
      console.log(
        '🔄 Connected to socket - waiting for server-push updates',
      );
      // FIXED: Don't reset previous status - maintain continuity to prevent spurious emissions
      // Only reset on initial mount, not on every reconnection
      // previousActivityStatusRef.current = null; // ❌ Removed - causes spurious emissions

      // Server automatically sends:
      // 1. my_presence event with current user's presence
      // 2. friends_presence event with current friends' presence
      // 3. online_users event with current online users
      // 4. Broadcast user_online events to friends when this user connects
      //
      // No manual requests needed - fully push-based architecture
    }
  }, [socket?.connected]);

  // ============================================================================
  // CLEANUP ON DISCONNECT
  // ============================================================================

  useEffect(() => {
    if (!socket?.connected) {
      // Reset presence state on disconnect
      setPresence({
        myPresence: null,
        friendsPresence: [],
        onlineUsers: [],
      });
    }
  }, [socket?.connected]);

  return {
    ...presence,
    updateActivityStatus,
    getMyPresence,
    getFriendsPresence,
    getOnlineUsers,
    updateOnlineStatusVisibility,
    activityState,

  };
}
