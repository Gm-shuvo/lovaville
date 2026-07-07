'use client';

import { SocketHookReturn, useSocket } from '@/hooks/useSocket';
import { useAuthStore } from '@/store/authStore';
import { ReactNode, createContext, useContext, useEffect } from 'react';
import { toast } from 'sonner';

// Create context for socket functionality
const SocketContext = createContext<SocketHookReturn | null>(null);

interface SocketProviderProps {
  children: ReactNode;
  /**
   * Whether to show connection status notifications
   * @default true
   */
  showNotifications?: boolean;
  /**
   * Whether to auto-connect when authenticated
   * @default true
   */
  autoConnect?: boolean;
  /**
   * Custom connection success message
   */
  onConnectionSuccess?: (socketId: string) => void;
  /**
   * Custom connection error handler
   */
  onConnectionError?: (error: string) => void;
}

/**
 * Socket Provider Component
 *
 * Provides automatic socket connection management for authenticated users.
 * Designed to be used in the main application layout to ensure users
 * are connected to real-time features throughout the app.
 *
 * Features:
 * - Automatic connection when user is authenticated
 * - Connection status notifications (optional)
 * - Graceful error handling and recovery
 * - Context-based socket access for child components
 * - SSR-safe (client-side only)
 */
export function SocketProvider({
  children,
  showNotifications = true,
  // Avoid duplicate auto-connects; the hook manages auto-connect
  autoConnect = false,
  onConnectionSuccess,
  onConnectionError,
}: SocketProviderProps) {
  const socket = useSocket();
  const { isAuthenticated } = useAuthStore();

  // Handle connection status changes
  useEffect(() => {
    if (!showNotifications) return;

    if (socket.status.connecting) {
      toast.loading('Connecting to real-time services...', {
        id: 'socket-connecting',
      });
    } else if (socket.status.connected) {
      toast.success('Connected to real-time services', {
        id: 'socket-connecting',
      });

      if (onConnectionSuccess && socket.socket?.id) {
        onConnectionSuccess(socket.socket.id);
      }
    } else if (socket.status.error) {
      toast.error(`Connection failed: ${socket.status.error}`, {
        id: 'socket-connecting',
        duration: 5000,
      });

      if (onConnectionError) {
        onConnectionError(socket.status.error);
      }
    }
  }, [socket.status, showNotifications, onConnectionSuccess, onConnectionError, socket.socket?.id]);

  // Log presence changes for debugging
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('👥 Presence state updated:', {
        myPresence: socket.presence.myPresence,
        friendsCount: socket.presence.friendsPresence.length,
        onlineUsersCount: socket.presence.onlineUsers.length,
      });
    }
  }, [socket.presence]);

  // Log notification changes for debugging
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('🔔 Notification state updated:', {
        hasLatestNotification: !!socket.notifications.latestNotification,
        lastUpdate: socket.notifications.lastUpdate,
      });
    }
  }, [socket.notifications]);

  // Auto-connect when authenticated (if enabled)
  useEffect(() => {
    if (autoConnect && isAuthenticated && !socket.status.connected && !socket.status.connecting) {
      console.log('🔌 SocketProvider: Auto-connecting for authenticated user');
      socket.connect();
    }
  }, [autoConnect, isAuthenticated, socket.status.connected, socket.status.connecting, socket]);

  // Provide socket context to children
  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
}

/**
 * Hook to access socket functionality from components
 *
 * @throws Error if used outside of SocketProvider
 */
export function useSocketContext(): SocketHookReturn {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocketContext must be used within a SocketProvider');
  }
  return context;
}

/**
 * Connection Status Indicator Component
 *
 * Displays current socket connection status with visual indicators.
 * Useful for debugging or showing connection state to users.
 */
export function ConnectionStatus({ className = '' }: { className?: string }) {
  const { status } = useSocketContext();

  const getStatusColor = () => {
    if (status.connected) return 'bg-success';
    if (status.connecting) return 'bg-warning';
    if (status.error) return 'bg-error';
    return 'bg-muted-foreground';
  };

  const getStatusText = () => {
    if (status.connected) return 'Connected';
    if (status.connecting) return 'Connecting...';
    if (status.error) return 'Disconnected';
    return 'Not connected';
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div
        className={`w-2 h-2 rounded-full ${getStatusColor()} ${
          status.connecting ? 'animate-pulse' : ''
        }`}
      />
      <span className="text-sm text-muted-foreground">
        {getStatusText()}
      </span>
      {status.reconnectAttempts > 0 && (
        <span className="text-xs text-warning">
          (Retry {status.reconnectAttempts})
        </span>
      )}
    </div>
  );
}

/**
 * Presence Indicator Component
 *
 * Shows user's current presence status and activity.
 * Useful for showing in user profile areas or navigation.
 */
export function PresenceIndicator({ className = '' }: { className?: string }) {
  const { presence } = useSocketContext();

  if (!presence.myPresence) {
    return null;
  }

  const getActivityColor = () => {
    switch (presence.myPresence?.activityStatus) {
      case 'active': return 'bg-success';
      case 'idle': return 'bg-warning';
      case 'typing': return 'bg-info';
      case 'away': return 'bg-muted-foreground';
      default: return 'bg-muted-foreground';
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="relative">
        <div className="w-3 h-3 rounded-full bg-muted" />
        <div
          className={`absolute inset-0 w-3 h-3 rounded-full ${getActivityColor()}`}
        />
      </div>
      <span className="text-sm capitalize">
        {presence.myPresence.activityStatus}
      </span>
    </div>
  );
}

/**
 * Online Friends Count Component
 *
 * Displays the number of friends currently online.
 * Updates in real-time as friends come online/offline.
 */
export function OnlineFriendsCount({ className = '' }: { className?: string }) {
  const { presence } = useSocketContext();

  const onlineFriendsCount = presence.friendsPresence.filter(
    friend => friend.status === 'online'
  ).length;

  if (onlineFriendsCount === 0) {
    return null;
  }

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <div className="w-2 h-2 rounded-full bg-success" />
      <span className="text-sm text-muted-foreground">
        {onlineFriendsCount} friend{onlineFriendsCount === 1 ? '' : 's'} online
      </span>
    </div>
  );
}

/**
 * Socket Debugging Panel (Development Only)
 *
 * Shows detailed socket information for debugging purposes.
 * Only renders in development environment.
 */
export function SocketDebugPanel() {
  const socket = useSocketContext();

  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 bg-black text-white p-4 rounded-lg text-xs max-w-sm z-50">
      <h4 className="font-bold mb-2">Socket Debug Info</h4>
      <div className="space-y-1">
        <div>ID: {socket.socket?.id || 'N/A'}</div>
        <div>Status: {socket.status.connected ? 'Connected' : 'Disconnected'}</div>
        <div>Transport: {socket.socket?.io?.engine?.transport?.name || 'N/A'}</div>
        <div>My Status: {socket.presence.myPresence?.activityStatus || 'N/A'}</div>
        <div>Friends Online: {socket.presence.friendsPresence.filter(f => f.status === 'online').length}</div>
        <div>Total Online: {socket.presence.onlineUsers.length}</div>
        {socket.status.error && (
          <div className="text-error">Error: {socket.status.error}</div>
        )}
      </div>
    </div>
  );
}
