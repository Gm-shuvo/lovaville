export enum UserActivityStatus {
  ACTIVE = 'active',
  IDLE = 'idle',
  TYPING = 'typing',
  AWAY = 'away',
}
export enum UserPresenceStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  AWAY = 'away',
}

export interface UserPresenceData {
  userId: string;
  email: string;
  socketId: string;
  status: UserPresenceStatus;
  activityStatus: UserActivityStatus;
  lastActiveAt: string;
  connectedAt?: string;
  disconnectedAt?: string;
  deviceInfo?: {
    userAgent: string;
    ipAddress: string;
  };
  showOnlineStatus: boolean; // Privacy setting
}

export interface PresenceChangeEvent {
  userId: string;
  email: string;
  status: UserPresenceStatus;
  activityStatus: UserActivityStatus;
  timestamp: Date;
  previousStatus?: UserPresenceStatus;
}

// ============================================================================
// SOCKET PRESENCE STATE INTERFACES
// ============================================================================

export interface PresenceState {
  myPresence: UserPresenceData | null;
  friendsPresence: UserPresenceData[];
  onlineUsers: UserPresenceData[];
}

export interface PresenceActions {
  updateActivityStatus: (activityStatus: UserActivityStatus) => void;
  getMyPresence: () => void;
  getFriendsPresence: () => void;
  getOnlineUsers: () => void;
  updateOnlineStatusVisibility: (showOnlineStatus: boolean) => void;
}

// ============================================================================
// ACTIVITY TRACKING INTERFACES
// ============================================================================

export interface ActivityState {
  isActive: boolean;
  isIdle: boolean;
  isAway: boolean;
  lastActivity: Date | null;
  lastActiveTime: number;
  inactivityDuration: number;
}

export interface ActivityConfig {
  idleTimeout: number; // Time to wait before considering user idle (2 minutes)
  awayTimeout: number; // Time to wait before considering user away (10 minutes)
  debounceOnline: number; // Debounce when coming back online (15-30 seconds)
  debounceIdle: number; // Debounce when going idle (1 minute)
  debounceAway: number; // Debounce when going away (2 minutes)
}

export interface ActivityActions {
  forceActivity: () => void;
  clearTimeouts: () => void;
}

export interface EnhancedActivityState extends ActivityState, ActivityActions {
  config: ActivityConfig;
  isTabVisible: boolean;
}

// ============================================================================
// HEARTBEAT SYSTEM INTERFACES
// ============================================================================

export interface HeartbeatState {
  lastHeartbeat: Date | null;
  heartbeatInterval: number;
  isHeartbeatActive: boolean;
}
