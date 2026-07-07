
import { BaseSocketContext as BaseSocketContextGeneric } from '@app/common/client';
import { Socket } from 'socket.io-client';

// ============================================================================
// FRONTEND-SPECIFIC SOCKET TYPES
// ============================================================================

// Frontend-specific socket context with properly typed Socket
export interface BaseSocketContext extends Omit<BaseSocketContextGeneric, 'socket'> {
  socket: Socket | null;
}

// Re-export commonly used types for convenience
export { UserActivityStatus } from '@app/common/client';
export type {
    EnhancedActivityState,
    NotificationActions,
    NotificationData,
    NotificationState,
    NotificationUpdateEvent,
    PresenceActions,
    PresenceState,
    SocketHookReturn,
    SocketStatus,
    UnreadCountUpdateEvent,
    UserPresenceData
} from '@app/common/client';

// ============================================================================
// SOCIAL REALTIME INTERFACE (imported from useSocialRealtime)
// ============================================================================

import type { MessagingSocketHookReturn } from './useMessagingSocket';
import type { SocialRealtimeActions } from './useSocialRealtime';

// ============================================================================
// FRONTEND SOCKET HOOK INTERFACE
// ============================================================================

// Frontend-specific socket hook return type with properly typed Socket
export interface FrontendSocketHookReturn extends Omit<import('@app/common/client').SocketHookReturn, 'socket'> {
  socket: Socket | null;
  social: SocialRealtimeActions;
  messaging: {
    joinConversation: MessagingSocketHookReturn['joinConversation'];
    leaveConversation: MessagingSocketHookReturn['leaveConversation'];
    startTyping: MessagingSocketHookReturn['startTyping'];
    stopTyping: MessagingSocketHookReturn['stopTyping'];
    typingUsers: MessagingSocketHookReturn['typingUsers'];
    getTypingUsersForConversation: MessagingSocketHookReturn['getTypingUsersForConversation'];
  };
}
