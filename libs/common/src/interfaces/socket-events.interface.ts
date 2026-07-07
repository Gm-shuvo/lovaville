import { UserRole } from '../enums/user-role.enum';

/**
 * Socket Event Types - Only for Currently Implemented Features
 *
 * This file contains socket event interfaces for features that are
 * already implemented in the microservices architecture.
 */

// ============================================================================
// SOCKET EVENT NAMES
// ============================================================================

export enum SocketEvents {
  // Friend Request Events
  FRIEND_REQUEST_RECEIVED = 'friend_request_received',
  FRIEND_REQUEST_ACCEPTED = 'friend_request_accepted',
  FRIEND_REQUEST_DECLINED = 'friend_request_declined',
  FRIEND_REQUEST_CANCELLED = 'friend_request_cancelled',

  // Follow Events
  NEW_FOLLOWER = 'new_follower',
  UNFOLLOWED = 'unfollowed',

  // Social Stats Events
  SOCIAL_STATS_UPDATED = 'social_stats_updated',

  // Profile Events
  PROFILE_UPDATED = 'profile_updated',

  // User Presence Events
  USER_ONLINE = 'user_online',
  USER_OFFLINE = 'user_offline',

  // Session Events
  NEW_SESSION_CREATED = 'new_session_created',
  SESSION_TERMINATED = 'session_terminated',
  EMERGENCY_LOGOUT = 'emergency_logout',
}

// ============================================================================
// FRIEND REQUEST EVENT PAYLOADS
// ============================================================================

export interface FriendRequestEventPayload {
  requestId: string;
  fromUser: {
    id: string;
    firstName: string;
    lastName: string;
    profilePictureUrl?: string;
  };
  toUserId: string;
  message?: string;
  timestamp: Date;
}

export interface FriendRequestResponseEventPayload {
  requestId: string;
  fromUserId: string;
  toUser: {
    id: string;
    firstName: string;
    lastName: string;
    profilePictureUrl?: string;
  };
  accepted: boolean; // true for accept, false for decline
  timestamp: Date;
}

export interface FriendRequestCancelledEventPayload {
  requestId: string;
  fromUserId: string;
  toUserId: string;
  cancelledBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
  timestamp: Date;
}

// ============================================================================
// FOLLOW EVENT PAYLOADS
// ============================================================================

export interface NewFollowerEventPayload {
  followerId: string;
  follower: {
    id: string;
    firstName: string;
    lastName: string;
    profilePictureUrl?: string;
  };
  followedUserId: string;
  timestamp: Date;
}

export interface UnfollowedEventPayload {
  followerId: string;
  followedUserId: string;
  unfollower: {
    id: string;
    firstName: string;
    lastName: string;
  };
  timestamp: Date;
}

// ============================================================================
// SOCIAL STATS EVENT PAYLOADS
// ============================================================================

export interface SocialStatsUpdatedEventPayload {
  userId: string;
  stats: {
    friendsCount: number;
    followersCount: number;
    followingCount: number;
  };
  previousStats: {
    friendsCount: number;
    followersCount: number;
    followingCount: number;
  };
  updatedAt: Date;
}

// ============================================================================
// PROFILE EVENT PAYLOADS
// ============================================================================

export interface ProfileUpdatedEventPayload {
  userId: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
  };
  changes: {
    profilePictureUrl?: string;
    bio?: string;
    location?: string;
    // Add other profile fields that friends should be notified about
  };
  timestamp: Date;
}

// ============================================================================
// USER PRESENCE EVENT PAYLOADS
// ============================================================================

export interface UserPresenceEventPayload {
  userId: string;
  status: 'online' | 'offline';
  lastActiveAt: Date;
  // Only sent to friends if showOnlineStatus is true
}

// ============================================================================
// SESSION EVENT PAYLOADS
// ============================================================================

export interface NewSessionEventPayload {
  userId: string;
  sessionId: string;
  deviceInfo: {
    deviceId: string;
    userAgent: string;
    ipAddress: string;
    location?: string;
  };
  timestamp: Date;
}

export interface SessionTerminatedEventPayload {
  userId: string;
  sessionId: string;
  reason: 'logout' | 'expired' | 'security' | 'admin';
  terminatedBy?: 'user' | 'system' | 'admin';
  timestamp: Date;
}

export interface EmergencyLogoutEventPayload {
  userId: string;
  reason: string;
  terminatedSessions: number;
  timestamp: Date;
}

// ============================================================================
// SOCKET CONNECTION INTERFACES
// ============================================================================

export interface SocketAuthPayload {
  token: string; // JWT access token
}

export interface AuthenticatedSocketUser {
  id: string;
  email: string;
  roles: UserRole[];
  socketId: string;
  connectedAt: Date;
}

// ============================================================================
// SOCKET ROOM INTERFACES
// ============================================================================

export interface SocketRooms {
  // User-specific room for personal notifications
  USER_ROOM: `user:${string}`; // e.g., "user:123"

  // Friends room for broadcasting to all friends
  FRIENDS_ROOM: `friends:${string}`; // e.g., "friends:123"

  // Session room for multi-device notifications
  SESSION_ROOM: `session:${string}`; // e.g., "session:123"
}

// ============================================================================
// SOCKET SERVER INTERFACES
// ============================================================================

export interface SocketServer {
  to(room: string): SocketServer;
  emit(event: SocketEvents, data: SocketEventPayload<SocketEvents>): void;
  join(room: string): void;
  leave(room: string): void;
}

export interface SocketClient {
  id: string;
  userId?: string;
  join(room: string): void;
  leave(room: string): void;
  emit(event: SocketEvents, data: SocketEventPayload<SocketEvents>): void;
  disconnect(): void;
}

// ============================================================================
// HELPER TYPES
// ============================================================================

export type SocketEventPayloadMap = {
  [SocketEvents.FRIEND_REQUEST_RECEIVED]: FriendRequestEventPayload;
  [SocketEvents.FRIEND_REQUEST_ACCEPTED]: FriendRequestResponseEventPayload;
  [SocketEvents.FRIEND_REQUEST_DECLINED]: FriendRequestResponseEventPayload;
  [SocketEvents.FRIEND_REQUEST_CANCELLED]: FriendRequestCancelledEventPayload;
  [SocketEvents.NEW_FOLLOWER]: NewFollowerEventPayload;
  [SocketEvents.UNFOLLOWED]: UnfollowedEventPayload;
  [SocketEvents.SOCIAL_STATS_UPDATED]: SocialStatsUpdatedEventPayload;
  [SocketEvents.PROFILE_UPDATED]: ProfileUpdatedEventPayload;
  [SocketEvents.USER_ONLINE]: UserPresenceEventPayload;
  [SocketEvents.USER_OFFLINE]: UserPresenceEventPayload;
  [SocketEvents.NEW_SESSION_CREATED]: NewSessionEventPayload;
  [SocketEvents.SESSION_TERMINATED]: SessionTerminatedEventPayload;
  [SocketEvents.EMERGENCY_LOGOUT]: EmergencyLogoutEventPayload;
};

export type SocketEventPayload<T extends SocketEvents> =
  SocketEventPayloadMap[T];
