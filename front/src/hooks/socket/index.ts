// Export types
export * from './types';

// Export individual hooks
export { useSocialRealtime } from './useSocialRealtime';
export { useSocketConnection } from './useSocketConnection';
export { useSocketEvents } from './useSocketEvents';
export { useSocketNotifications } from './useSocketNotifications';
export { useSocketPresence } from './useSocketPresence';

// Main socket hook will be exported from the new useSocket.ts file
export { useSocket } from '../useSocket';
