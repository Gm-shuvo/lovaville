'use client';

import { useAuth } from '@/hooks/useAuth';
import { authUtils } from '@/lib/auth';
import { CONNECTION_EVENT_PATTERNS } from '@app/microservices';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Socket, io } from 'socket.io-client';
import { BaseSocketContext, SocketStatus } from './types';

// Build socket URL that works for localhost and LAN access during development
const SOCKET_URL = typeof window !== 'undefined'
  ? (process.env.NEXT_PUBLIC_SOCKET_URL || `${window.location.protocol}//${window.location.hostname}:3007`)
  : (process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3007');
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_DELAY = 1000;
const MAX_TOKEN_REFRESH_ATTEMPTS = 3;

/**
 * Base Socket Connection Hook
 *
 * Handles the core socket connection logic including:
 * - Connection establishment and management
 * - JWT authentication
 * - Reconnection with exponential backoff
 * - Connection status tracking
 * - Basic socket event handlers (connect, disconnect, auth)
 */
export function useSocketConnection(): BaseSocketContext & {
  connect: () => void;
  disconnect: () => void;
} {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [status, setStatus] = useState<SocketStatus>({
    connected: false,
    connecting: false,
    error: null,
    reconnectAttempts: 0,
  });

  const { token, isAuthenticated } = useAuth();
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const tokenRefreshAttemptsRef = useRef(0);
  const isRefreshingTokenRef = useRef(false);
  const isConnectingRef = useRef(false);
  // Debounce guard to prevent rapid duplicate connects during dev/HMR
  const lastConnectAttemptTsRef = useRef(0);

  // Store stable socket reference to prevent infinite re-renders
  const socketRef = useRef<Socket | null>(null);

  // Update ref whenever socket changes but keep original socket state for compatibility
  useEffect(() => {
    socketRef.current = socket;
  }, [socket]);

  // ============================================================================
  // TOKEN REFRESH INTEGRATION
  // ============================================================================

  const refreshToken = useCallback(async (): Promise<string | null> => {
    if (isRefreshingTokenRef.current) {
      console.log('🔄 Token refresh already in progress, waiting...');
      // Wait for ongoing refresh to complete
      const maxWait = 10000; // 10 seconds
      const startTime = Date.now();

      while (isRefreshingTokenRef.current && Date.now() - startTime < maxWait) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Check if we have a new token after waiting
      // Get fresh token from auth store
      const { useAuthStore } = await import('@/store/authStore');
      const newToken = useAuthStore.getState().accessToken;
      return newToken && !authUtils.token.isExpired(newToken) ? newToken : null;
    }

    if (tokenRefreshAttemptsRef.current >= MAX_TOKEN_REFRESH_ATTEMPTS) {
      console.log('❌ Max token refresh attempts reached');
      return null;
    }

    try {
      isRefreshingTokenRef.current = true;
      tokenRefreshAttemptsRef.current += 1;

      console.log(
        `🔄 Attempting token refresh (attempt ${tokenRefreshAttemptsRef.current}/${MAX_TOKEN_REFRESH_ATTEMPTS})`,
      );

      // Import refresh function dynamically to avoid circular dependencies
      const { refreshAuthTokens } = await import('@/lib/api');

      // Call the token refresh function directly
      await refreshAuthTokens();

      // Get the potentially refreshed token
      const { useAuthStore } = await import('@/store/authStore');
      const newToken = useAuthStore.getState().accessToken;

      if (newToken && !authUtils.token.isExpired(newToken)) {
        console.log('✅ Token refresh successful');
        tokenRefreshAttemptsRef.current = 0; // Reset counter on success
        return newToken;
      } else {
        console.log('❌ Token refresh failed - no valid token available');
        return null;
      }
    } catch (error) {
      console.error('❌ Token refresh error:', error);
      return null;
    } finally {
      isRefreshingTokenRef.current = false;
    }
  }, []);

  const getValidToken = useCallback(async (): Promise<string | null> => {
    // Check if current token is valid
    if (token && !authUtils.token.isExpired(token)) {
      return token;
    }

    console.log(
      '🔍 Current token is expired or missing, attempting refresh...',
    );
    return await refreshToken();
  }, [token, refreshToken]);

  // ============================================================================
  // CONNECTION MANAGEMENT
  // ============================================================================

  const connect = useCallback(async () => {
    // Debounce: skip if a connect started very recently
    const nowTs = Date.now();
    if (nowTs - lastConnectAttemptTsRef.current < 300) {
      console.log('⏳ Skipping connect due to debounce window');
      return;
    }
    lastConnectAttemptTsRef.current = nowTs;

    if (socket?.connected || socketRef.current?.connected) {
      return;
    }

    if (status.connecting || isConnectingRef.current) {
      return;
    }

    if (socket || socketRef.current) {
      return;
    }

    // Get valid token (refresh if needed)
    const validToken = await getValidToken();

    if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
      console.log('❌ Max reconnection attempts reached');
      return;
    }

    if (!validToken) {
      console.log(
        '❌ Cannot connect: No valid token available after refresh attempts',
      );
      setStatus(prev => ({
        ...prev,
        connecting: false,
        error: 'Authentication failed: Unable to refresh token',
      }));
      return;
    }

    console.log('🔗 Attempting to connect to socket server...', {
      url: SOCKET_URL,
      hasToken: !!validToken,
      isAuthenticated,
      tokenExpired: authUtils.token.isExpired(validToken),
    });

    setStatus(prev => ({ ...prev, connecting: true, error: null }));
    isConnectingRef.current = true;

    // Create socket instance with valid token
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: {
        token: validToken, // Send JWT token for authentication
      },
      timeout: 10000,
      reconnection: false, // We'll handle reconnection manually
    });

    // Function to schedule reconnection attempts
    const scheduleReconnect = () => {
      if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
        console.log('❌ Max reconnection attempts reached');
        setStatus(prev => ({
          ...prev,
          error: 'Max reconnection attempts reached',
        }));
        return;
      }

      const delay = RECONNECT_DELAY * Math.pow(2, reconnectAttemptsRef.current);
      reconnectAttemptsRef.current += 1;

      console.log(
        `🔄 Scheduling reconnection attempt ${reconnectAttemptsRef.current} in ${delay}ms`,
      );

      setStatus(prev => ({
        ...prev,
        reconnectAttempts: reconnectAttemptsRef.current,
      }));

      reconnectTimeoutRef.current = setTimeout(() => {
        const current = socketRef.current;
        if (isAuthenticated && !(current && current.connected)) {
          void connect(); // Async call
        }
      }, delay) as NodeJS.Timeout;
    };

    // ============================================================================
    // CORE SOCKET EVENT HANDLERS
    // ============================================================================

    newSocket.on(CONNECTION_EVENT_PATTERNS.CONNECT, () => {
      console.log('✅ Socket connected successfully!', {
        socketId: newSocket.id,
        transport: newSocket.io.engine.transport.name,
      });

      setStatus({
        connected: true,
        connecting: false,
        error: null,
        reconnectAttempts: 0,
      });

      reconnectAttemptsRef.current = 0;
      isConnectingRef.current = false;
    });

    newSocket.on(CONNECTION_EVENT_PATTERNS.DISCONNECT, reason => {
      console.log('❌ Socket disconnected:', reason);

      setStatus(prev => ({
        ...prev,
        connected: false,
        connecting: false,
        error: `Disconnected: ${reason}`,
      }));
      isConnectingRef.current = false;

      // Attempt reconnection if not a manual disconnect
      if (
        reason !== 'io client disconnect' &&
        isAuthenticated &&
        reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS
      ) {
        scheduleReconnect();
      }
    });

    newSocket.on(CONNECTION_EVENT_PATTERNS.CONNECT_ERROR, error => {
      console.error('🚫 Socket connection error:', error);

      setStatus(prev => ({
        ...prev,
        connected: false,
        connecting: false,
        error: error.message || 'Connection failed',
      }));
      isConnectingRef.current = false;

      // Attempt reconnection
      if (
        isAuthenticated &&
        reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS
      ) {
        scheduleReconnect();
      }
    });

    // ============================================================================
    // AUTHENTICATION EVENT LISTENERS
    // ============================================================================

    newSocket.on(CONNECTION_EVENT_PATTERNS.AUTH_SUCCESS, data => {
      console.log('🔐 Authentication successful:', data);
      setStatus(prev => ({
        ...prev,
        error: null,
      }));
    });

    newSocket.on(CONNECTION_EVENT_PATTERNS.AUTH_ERROR, async data => {
      console.error('🚫 Authentication failed:', data);

      // If auth fails, try to refresh token once before giving up
      if (tokenRefreshAttemptsRef.current < MAX_TOKEN_REFRESH_ATTEMPTS) {
        console.log(
          '🔄 Auth failed, attempting token refresh before retrying...',
        );
        const refreshedToken = await refreshToken();

        if (refreshedToken) {
          console.log(
            '✅ Token refreshed after auth failure, will retry connection',
          );
          // Try to re-authenticate current socket once with new token
          try {
            (newSocket as unknown as { auth: Record<string, unknown> }).auth = { token: refreshedToken };
            newSocket.connect();
            return;
          } catch {
            // Fallback to scheduling reconnect
            if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
              scheduleReconnect();
              return;
            }
          }
        }
      }

      // If refresh failed or max attempts reached, stop trying
      console.log(
        '❌ Authentication failed permanently - stopping reconnection attempts',
      );
      setStatus(prev => ({
        ...prev,
        error: `Authentication failed: ${data.message}`,
      }));
      isConnectingRef.current = false;
      if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
        scheduleReconnect();
      } else {
        reconnectAttemptsRef.current = MAX_RECONNECT_ATTEMPTS;
        tokenRefreshAttemptsRef.current = MAX_TOKEN_REFRESH_ATTEMPTS;
      }
    });

    newSocket.on(CONNECTION_EVENT_PATTERNS.CONNECTION_ERROR, data => {
      console.error('💥 Connection error:', data);
      setStatus(prev => ({
        ...prev,
        error: `Connection error: ${data.message}`,
      }));
    });

    setSocket(newSocket);
  }, [
    isAuthenticated,
    status.connecting,
    getValidToken,
    refreshToken,
    socket,
  ]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setSocket(null);

    setStatus({
      connected: false,
      connecting: false,
      error: null,
      reconnectAttempts: 0,
    });

    reconnectAttemptsRef.current = 0;
    tokenRefreshAttemptsRef.current = 0;
    isConnectingRef.current = false;
  }, []);

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  const emit = useCallback((event: string, data?: unknown) => {
    const currentSocket = socketRef.current;
    if (currentSocket?.connected) {
      console.log(`📤 Emitting event: ${event}`, data);
      currentSocket.emit(event, data);
    } else {
      console.warn(`⚠️ Cannot emit '${event}': socket not connected`);
    }
  }, []); // Remove socket dependency to prevent infinite loops

  const on = useCallback(
    (event: string, callback: (...args: unknown[]) => void) => {
      const currentSocket = socketRef.current;
      if (currentSocket) {
        currentSocket.on(event, callback);
      }
    },
    [],
  );

  const off = useCallback(
    (event: string, callback?: (...args: unknown[]) => void) => {
      const currentSocket = socketRef.current;
      if (currentSocket) {
        if (callback) {
          currentSocket.off(event, callback);
        } else {
          currentSocket.off(event);
        }
      }
    },
    [],
  );

  // ============================================================================
  // EFFECTS
  // ============================================================================

  useEffect(() => {
    if (isAuthenticated && token && !status.connected && !status.connecting) {
      void connect();
    } else if (!isAuthenticated && socketRef.current) {
      disconnect();
      tokenRefreshAttemptsRef.current = 0;
    }
  }, [isAuthenticated, token, status.connected, status.connecting, connect, disconnect]);

  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!socket) return;

    if (socketRef.current && socketRef.current !== socket) {
      socketRef.current.disconnect();
      socketRef.current.removeAllListeners();
    }

    socketRef.current = socket;
  }, [socket]);

  return {
    socket,
    status,
    emit,
    on,
    off,
    connect,
    disconnect,
  };
}
