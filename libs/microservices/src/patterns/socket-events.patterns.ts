/**
 * Socket Event Patterns
 *
 * Centralized definition of all socket events used throughout the application.
 * This ensures consistency between frontend and backend socket implementations.
 *
 * Pattern structure mirrors the route patterns for consistency.
 */

// ============================================================================
// PRESENCE EVENT PATTERNS
// ============================================================================

export const PRESENCE_EVENT_PATTERNS = {
  // Client → Server Events (Incoming)
  UPDATE_ACTIVITY_STATUS: 'update_activity_status',
  GET_MY_PRESENCE: 'get_my_presence',
  GET_FRIENDS_PRESENCE: 'get_friends_presence',
  GET_ONLINE_USERS: 'get_online_users',
  UPDATE_ONLINE_STATUS_VISIBILITY: 'update_online_status_visibility',

  // Server → Client Events (Outgoing)
  MY_PRESENCE: 'my_presence',
  FRIENDS_PRESENCE: 'friends_presence',
  ONLINE_USERS: 'online_users',
  ACTIVITY_STATUS_UPDATED: 'activity_status_updated',
  ONLINE_STATUS_VISIBILITY_UPDATED: 'online_status_visibility_updated',
  USER_ONLINE: 'user_online',
  USER_OFFLINE: 'user_offline',
  PRESENCE_CHANGED: 'presence_changed',
} as const;

// ============================================================================
// NOTIFICATION EVENT PATTERNS
// ============================================================================

export const NOTIFICATION_EVENT_PATTERNS = {
  // Client → Server Events (Incoming)
  REQUEST_UNREAD_COUNT: 'request_unread_count',
  MARK_NOTIFICATION_READ: 'mark_notification_read',
  MARK_ALL_NOTIFICATIONS_READ: 'mark_all_notifications_read',

  // Server → Client Events (Outgoing)
  NEW_NOTIFICATION: 'new_notification',
  NOTIFICATION_READ: 'notification_read',
  UNREAD_COUNT_UPDATE: 'unread_count_update',
  BULK_NOTIFICATIONS: 'bulk_notifications',
  NOTIFICATION_DELIVERED: 'notification_delivered',
} as const;

// ============================================================================
// CONNECTION EVENT PATTERNS
// ============================================================================

export const CONNECTION_EVENT_PATTERNS = {
  // Basic Connection Events
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error',

  // Authentication Events
  AUTH_SUCCESS: 'auth_success',
  AUTH_ERROR: 'auth_error',
  CONNECTION_ESTABLISHED: 'connection_established',
  CONNECTION_ERROR: 'connection_error',

  // Heartbeat Events
  PING: 'ping',
  PONG: 'pong',
  HEARTBEAT: 'heartbeat',

  // Status Events
  USER_CONNECTED: 'user_connected',
  USER_DISCONNECTED: 'user_disconnected',
} as const;

// ============================================================================
// SYSTEM EVENT PATTERNS
// ============================================================================

export const SYSTEM_EVENT_PATTERNS = {
  // Server Status
  GET_SERVER_STATUS: 'get_server_status',
  SERVER_STATUS: 'server_status',

  // Debug and Testing
  HELLO_MESSAGE: 'hello',
  HELLO_RESPONSE: 'hello_response',

  // Error Handling
  ERROR: 'error',
  VALIDATION_ERROR: 'validation_error',

  // System Messages
  SYSTEM_MESSAGE: 'system_message',
  MAINTENANCE_MODE: 'maintenance_mode',
} as const;

// ============================================================================
// SOCIAL EVENT PATTERNS (Extended from existing SocketEvents)
// ============================================================================

export const SOCIAL_EVENT_PATTERNS = {
  // Friend Request Events
  FRIEND_REQUEST_RECEIVED: 'friend_request_received',
  FRIEND_REQUEST_ACCEPTED: 'friend_request_accepted',
  FRIEND_REQUEST_DECLINED: 'friend_request_declined',
  FRIEND_REQUEST_CANCELLED: 'friend_request_cancelled',

  // Follow Events
  NEW_FOLLOWER: 'new_follower',
  UNFOLLOWED: 'unfollowed',

  // Post Reaction Events - Real-time updates
  POST_REACTION_ADDED: 'post_reaction_added',
  POST_REACTION_UPDATED: 'post_reaction_updated',
  POST_REACTION_REMOVED: 'post_reaction_removed',

  // Comment Reaction Events - Real-time updates
  COMMENT_REACTION_ADDED: 'comment_reaction_added',
  COMMENT_REACTION_UPDATED: 'comment_reaction_updated',
  COMMENT_REACTION_REMOVED: 'comment_reaction_removed',

  // Post Events - Real-time updates
  POST_CREATED: 'post_created',
  POST_UPDATED: 'post_updated',
  POST_DELETED: 'post_deleted',

  // Comment Events - Real-time updates
  COMMENT_CREATED: 'comment_created',
  COMMENT_UPDATED: 'comment_updated',
  COMMENT_DELETED: 'comment_deleted',

  // Social Stats Events
  SOCIAL_STATS_UPDATED: 'social_stats_updated',

  // Profile Events
  PROFILE_UPDATED: 'profile_updated',

  // Moderation Events - Real-time updates
  CONTENT_MODERATION_STARTED: 'content_moderation_started',
  CONTENT_MODERATION_COMPLETED: 'content_moderation_completed',
  CONTENT_MODERATION_FAILED: 'content_moderation_failed',
  CONTENT_APPROVED: 'content_approved',
  CONTENT_REJECTED: 'content_rejected',
  CONTENT_FLAGGED: 'content_flagged',
} as const;

// ============================================================================
// SESSION EVENT PATTERNS
// ============================================================================

export const SESSION_EVENT_PATTERNS = {
  // Session Management
  NEW_SESSION_CREATED: 'new_session_created',
  SESSION_TERMINATED: 'session_terminated',
  EMERGENCY_LOGOUT: 'emergency_logout',
  SESSION_EXPIRED: 'session_expired',

  // Security Events
  SUSPICIOUS_ACTIVITY: 'suspicious_activity',
  ACCOUNT_LOCKED: 'account_locked',
  PASSWORD_CHANGED: 'password_changed',
} as const;

// ============================================================================
// COMBINED PATTERNS (for convenience)
// ============================================================================

export const SOCKET_EVENT_PATTERNS = {
  ...PRESENCE_EVENT_PATTERNS,
  ...NOTIFICATION_EVENT_PATTERNS,
  ...CONNECTION_EVENT_PATTERNS,
  ...SYSTEM_EVENT_PATTERNS,
  ...SOCIAL_EVENT_PATTERNS,
  ...SESSION_EVENT_PATTERNS,
} as const;

// ============================================================================
// TYPE DEFINITIONS FOR PATTERNS
// ============================================================================

export type PresenceEventPattern = keyof typeof PRESENCE_EVENT_PATTERNS;
export type NotificationEventPattern = keyof typeof NOTIFICATION_EVENT_PATTERNS;
export type ConnectionEventPattern = keyof typeof CONNECTION_EVENT_PATTERNS;
export type SystemEventPattern = keyof typeof SYSTEM_EVENT_PATTERNS;
export type SocialEventPattern = keyof typeof SOCIAL_EVENT_PATTERNS;
export type SessionEventPattern = keyof typeof SESSION_EVENT_PATTERNS;
export type SocketEventPattern = keyof typeof SOCKET_EVENT_PATTERNS;

// Event pattern values as union types for type safety
export type PresenceEventValue =
  (typeof PRESENCE_EVENT_PATTERNS)[PresenceEventPattern];
export type NotificationEventValue =
  (typeof NOTIFICATION_EVENT_PATTERNS)[NotificationEventPattern];
export type ConnectionEventValue =
  (typeof CONNECTION_EVENT_PATTERNS)[ConnectionEventPattern];
export type SystemEventValue =
  (typeof SYSTEM_EVENT_PATTERNS)[SystemEventPattern];
export type SocialEventValue =
  (typeof SOCIAL_EVENT_PATTERNS)[SocialEventPattern];
export type SessionEventValue =
  (typeof SESSION_EVENT_PATTERNS)[SessionEventPattern];
export type SocketEventValue =
  (typeof SOCKET_EVENT_PATTERNS)[SocketEventPattern];
