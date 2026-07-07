'use client';

import { useCallback, useEffect } from 'react';
import { BaseSocketContext } from './types';

/**
 * Socket Events Hook
 *
 * Handles basic/testing socket events including:
 * - Hello/response messages

 * - Server status requests
 * - Error handling
 * - General debugging events
 */
export function useSocketEvents(socketContext: BaseSocketContext) {
  const { socket, emit, on, off } = socketContext;

  // ============================================================================
  // BASIC EVENT METHODS
  // ============================================================================

  const sendHello = useCallback((data: { message: string; name: string }) => {
    emit('hello', data);
  }, [emit]);



  const getServerStatus = useCallback(() => {
    emit('get_server_status');
  }, [emit]);

  // ============================================================================
  // SOCKET EVENT LISTENERS
  // ============================================================================

  useEffect(() => {
    if (!socket) return;

    // ============================================================================
    // BASIC EVENT HANDLERS
    // ============================================================================

    const handleHelloResponse = (data: unknown) => {
      console.log('💬 Hello response:', data);
    };



    const handleServerStatus = (data: unknown) => {
      console.log('📊 Server status:', data);
    };

    const handleError = (data: unknown) => {
      console.error('❌ Socket error:', data);
    };

    // ============================================================================
    // REGISTER EVENT LISTENERS
    // ============================================================================

    on('hello_response', (...args) => handleHelloResponse(args[0]));

    on('server_status', (...args) => handleServerStatus(args[0]));
    on('error', (...args) => handleError(args[0]));

    // ============================================================================
    // CLEANUP EVENT LISTENERS
    // ============================================================================

    return () => {
      off('hello_response');

      off('server_status');
      off('error');
    };
  }, [socket, on, off]);

  return {
    sendHello,

    getServerStatus,
  };
}
