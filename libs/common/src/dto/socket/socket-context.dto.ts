import { NotificationState } from '../notification/notification-socket.dto';
import {
  EnhancedActivityState,
  HeartbeatState,
  PresenceState,
} from '../presence/user-presence.dto';

// ============================================================================
// SOCKET CONNECTION INTERFACES
// ============================================================================

export interface SocketStatus {
  connected: boolean;
  connecting: boolean;
  error: string | null;
  reconnectAttempts: number;
}

// Generic socket interface - platform agnostic
export interface BaseSocketContext {
  socket: unknown; // Generic socket instance - will be typed specifically in frontend/backend
  status: SocketStatus;
  emit: (event: string, data?: unknown) => void;
  on: (event: string, callback: (...args: unknown[]) => void) => void;
  off: (event: string, callback?: (...args: unknown[]) => void) => void;
}

// ============================================================================
// COMPLETE SOCKET HOOK INTERFACE
// ============================================================================

export interface SocketHookReturn extends BaseSocketContext {
  presence: PresenceState;
  notifications: NotificationState;
  connect: () => void;
  disconnect: () => void;
  // Presence methods
  updateActivityStatus: (
    activityStatus: import('../presence/user-presence.dto').UserActivityStatus,
  ) => void;
  getMyPresence: () => void;
  getFriendsPresence: () => void;
  getOnlineUsers: () => void;
  updateOnlineStatusVisibility: (showOnlineStatus: boolean) => void;
  // Enhanced activity tracking
  activityState?: EnhancedActivityState;
  // Heartbeat system
  heartbeat?: HeartbeatState;
  // Notification methods
  requestUnreadCount: () => void;
  markNotificationRead: (notificationId: string) => void;
}
