'use client';

import { messagingKeys } from '@/hooks/api/useMessagingApi';
import { useAuth } from '@/hooks/useAuth';
import type {
    ConversationSocketEvent,
    MessageSocketEvent,
    TypingUser
} from '@/types/messaging';
import { MESSAGE_SOCKET_PATTERNS } from '@app/microservices';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { BaseSocketContext } from './types';

// ============================================================================
// TYPING INDICATOR MANAGEMENT
// ============================================================================

const TYPING_TIMEOUT = 3000; // 3 seconds

/**
 * Hook for managing real-time messaging functionality
 */
export function useMessagingSocket(socketContext: BaseSocketContext) {
  const { socket, on, off } = socketContext;
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  // Typing indicator state
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const typingTimeoutRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  // ============================================================================
  // CONVERSATION MANAGEMENT
  // ============================================================================

  /**
   * Join a conversation room for real-time updates
   */
  const joinConversation = useCallback((conversationId: string) => {
    if (!socket) return;

    socket.emit(MESSAGE_SOCKET_PATTERNS.JOIN_CONVERSATION, {
      conversationId,
    });
  }, [socket]);

  /**
   * Leave a conversation room
   */
  const leaveConversation = useCallback((conversationId: string) => {
    if (!socket) return;

    socket.emit(MESSAGE_SOCKET_PATTERNS.LEAVE_CONVERSATION, {
      conversationId,
    });
  }, [socket]);

  // ============================================================================
  // TYPING INDICATORS
  // ============================================================================

  /**
   * Start typing indicator
   */
  const startTyping = useCallback((conversationId: string) => {
    if (!socket) return;

    socket.emit(MESSAGE_SOCKET_PATTERNS.TYPING_START, {
      conversationId,
    });
  }, [socket]);

  /**
   * Stop typing indicator
   */
  const stopTyping = useCallback((conversationId: string) => {
    if (!socket) return;

    socket.emit(MESSAGE_SOCKET_PATTERNS.TYPING_STOP, {
      conversationId,
    });
  }, [socket]);

  /**
   * Handle typing timeout
   */
  const handleTypingTimeout = useCallback((userId: string) => {
    setTypingUsers(prev => prev.filter(user => user.userId !== userId));

    const timeout = typingTimeoutRef.current.get(userId);
    if (timeout) {
      clearTimeout(timeout);
      typingTimeoutRef.current.delete(userId);
    }
  }, []);

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  /**
   * Handle new message events
   */
  const handleMessageReceived = useCallback((...args: unknown[]) => {
    try {
      const [eventData] = args as [{ conversationId: string; message: { senderId: string } }];
      console.log('Message received event:', eventData);

      if (eventData.conversationId && eventData.message) {
        // Only invalidate if this is not our own message to avoid duplication
        // React Query mutations already handle optimistic updates for our own messages
        const isOwnMessage = eventData.message.senderId === userId;

        if (!isOwnMessage) {
          // Invalidate both regular messages and infinite messages for the conversation
          queryClient.invalidateQueries({
            queryKey: messagingKeys.messages(eventData.conversationId),
          });
          queryClient.invalidateQueries({
            queryKey: messagingKeys.infiniteMessages(eventData.conversationId),
          });
        }

        // Always update conversations list and unread count for any message
        queryClient.invalidateQueries({
          queryKey: messagingKeys.conversations(),
        });

        queryClient.invalidateQueries({
          queryKey: messagingKeys.unreadCount(),
        });

        // Remove typing indicator for the sender
        setTypingUsers(prev =>
          prev.filter(user =>
            !(user.userId === eventData.message.senderId && user.conversationId === eventData.conversationId)
          )
        );
      }
    } catch (error) {
      console.error('Error handling message received event:', error);
    }
  }, [queryClient, userId]);

  /**
   * Handle message edited events
   */
  const handleMessageEdited = useCallback((...args: unknown[]) => {
    try {
      const [eventData] = args as [{ conversationId: string }];
      console.log('Message edited event:', eventData);

      // Invalidate messages for the conversation
      if (eventData.conversationId) {
        queryClient.invalidateQueries({
          queryKey: messagingKeys.messages(eventData.conversationId),
        });
        queryClient.invalidateQueries({
          queryKey: messagingKeys.infiniteMessages(eventData.conversationId),
        });

        // Invalidate conversations list to update last message if needed
        queryClient.invalidateQueries({
          queryKey: messagingKeys.conversations(),
        });
      }
    } catch (error) {
      console.error('Error handling message edited event:', error);
    }
  }, [queryClient]);

  /**
   * Handle message deleted events
   */
  const handleMessageDeleted = useCallback((...args: unknown[]) => {
    try {
      const [messageData] = args as [MessageSocketEvent];

      if (messageData.type === 'message_deleted') {
        // Invalidate messages for the conversation
        queryClient.invalidateQueries({
          queryKey: messagingKeys.messages(messageData.conversationId),
        });
        queryClient.invalidateQueries({
          queryKey: messagingKeys.infiniteMessages(messageData.conversationId),
        });

        // Invalidate conversations list to update last message if needed
        queryClient.invalidateQueries({
          queryKey: messagingKeys.conversations(),
        });
      }
    } catch (error) {
      console.error('Error handling message deleted event:', error);
    }
  }, [queryClient]);

  /**
   * Handle message reaction events
   */
  const handleMessageReaction = useCallback((...args: unknown[]) => {
    try {
      const [reactionData] = args as [MessageSocketEvent];

      if (reactionData.type === 'message_reaction_added' || reactionData.type === 'message_reaction_removed') {
        // Invalidate messages for the conversation to refresh reactions
        queryClient.invalidateQueries({
          queryKey: messagingKeys.messages(reactionData.conversationId),
        });
        queryClient.invalidateQueries({
          queryKey: messagingKeys.infiniteMessages(reactionData.conversationId),
        });
      }
    } catch (error) {
      console.error('Error handling message reaction event:', error);
    }
  }, [queryClient]);

  /**
   * Handle conversation events
   */
  const handleConversationEvent = useCallback((...args: unknown[]) => {
    try {
      const [conversationData] = args as [ConversationSocketEvent];

      switch (conversationData.type) {
        case 'conversation_created':
        case 'conversation_updated':
          // Invalidate conversations list
          queryClient.invalidateQueries({
            queryKey: messagingKeys.conversations(),
          });

          if (conversationData.conversation) {
            // Update specific conversation cache
            queryClient.setQueryData(
              messagingKeys.conversation(conversationData.conversation.id),
              conversationData.conversation,
            );
          }
          break;

        case 'participant_added':
        case 'participant_removed':
          // Invalidate conversation and participants
          queryClient.invalidateQueries({
            queryKey: messagingKeys.conversation(conversationData.conversationId),
          });
          queryClient.invalidateQueries({
            queryKey: messagingKeys.participants(conversationData.conversationId),
          });
          break;

        case 'participant_left':
          // Invalidate conversation and participants
          queryClient.invalidateQueries({
            queryKey: messagingKeys.conversation(conversationData.conversationId),
          });
          queryClient.invalidateQueries({
            queryKey: messagingKeys.participants(conversationData.conversationId),
          });
          break;
      }
    } catch (error) {
      console.error('Error handling conversation event:', error);
    }
  }, [queryClient]);

  /**
   * Handle typing indicator events (both start and stop)
   */
  const handleTypingIndicator = useCallback((...args: unknown[]) => {
    try {
      const [eventData] = args as [{ userId: string; userName?: string; conversationId: string; isTyping: boolean }];
      console.log('Typing indicator event:', eventData);

      // Don't show typing indicator for current user
      if (eventData.userId === userId) {
        return;
      }

      if (eventData.isTyping) {
        // User started typing
        const newTypingUser: TypingUser = {
          userId: eventData.userId,
          userName: eventData.userName || `User ${eventData.userId.slice(0, 8)}`,
          conversationId: eventData.conversationId,
          timestamp: new Date(),
        };

        setTypingUsers(prev => {
          // Remove existing entry for this user
          const filtered = prev.filter(user => user.userId !== eventData.userId);
          return [...filtered, newTypingUser];
        });

        // Set timeout to remove typing indicator
        const existingTimeout = typingTimeoutRef.current.get(eventData.userId);
        if (existingTimeout) {
          clearTimeout(existingTimeout);
        }

        const timeout = setTimeout(() => {
          handleTypingTimeout(eventData.userId);
        }, TYPING_TIMEOUT);

        typingTimeoutRef.current.set(eventData.userId, timeout);
      } else {
        // User stopped typing
        handleTypingTimeout(eventData.userId);
      }
    } catch (error) {
      console.error('Error handling typing indicator event:', error);
    }
  }, [handleTypingTimeout, userId]);


  // ============================================================================
  // SOCKET EVENT REGISTRATION
  // ============================================================================

  useEffect(() => {
    if (!socket) return;

    // Register event handlers
    on(MESSAGE_SOCKET_PATTERNS.MESSAGE_RECEIVED, handleMessageReceived);
    on(MESSAGE_SOCKET_PATTERNS.MESSAGE_UPDATED, handleMessageEdited);
    on(MESSAGE_SOCKET_PATTERNS.MESSAGE_DELETED_NOTIFICATION, handleMessageDeleted);
    on(MESSAGE_SOCKET_PATTERNS.MESSAGE_REACTION_ADDED, handleMessageReaction);
    on(MESSAGE_SOCKET_PATTERNS.MESSAGE_REACTION_REMOVED, handleMessageReaction);
    on(MESSAGE_SOCKET_PATTERNS.CONVERSATION_UPDATED, handleConversationEvent);
    on(MESSAGE_SOCKET_PATTERNS.PARTICIPANT_JOINED, handleConversationEvent);
    on(MESSAGE_SOCKET_PATTERNS.PARTICIPANT_LEFT, handleConversationEvent);
    on(MESSAGE_SOCKET_PATTERNS.TYPING_INDICATOR, handleTypingIndicator);

    // Also listen for social events that might be emitted directly
    on('message_received', handleMessageReceived);
    on('message_updated', handleMessageEdited);
    on('message_deleted', handleMessageDeleted);
    on('conversation_updated', handleConversationEvent);
    on('participant_joined', handleConversationEvent);
    on('participant_left', handleConversationEvent);

    // Cleanup function
    return () => {
      off(MESSAGE_SOCKET_PATTERNS.MESSAGE_RECEIVED, handleMessageReceived);
      off(MESSAGE_SOCKET_PATTERNS.MESSAGE_UPDATED, handleMessageEdited);
      off(MESSAGE_SOCKET_PATTERNS.MESSAGE_DELETED_NOTIFICATION, handleMessageDeleted);
      off(MESSAGE_SOCKET_PATTERNS.MESSAGE_REACTION_ADDED, handleMessageReaction);
      off(MESSAGE_SOCKET_PATTERNS.MESSAGE_REACTION_REMOVED, handleMessageReaction);
      off(MESSAGE_SOCKET_PATTERNS.CONVERSATION_UPDATED, handleConversationEvent);
      off(MESSAGE_SOCKET_PATTERNS.PARTICIPANT_JOINED, handleConversationEvent);
      off(MESSAGE_SOCKET_PATTERNS.PARTICIPANT_LEFT, handleConversationEvent);
      off(MESSAGE_SOCKET_PATTERNS.TYPING_INDICATOR, handleTypingIndicator);

      // Clean up social events
      off('message_received', handleMessageReceived);
      off('message_updated', handleMessageEdited);
      off('message_deleted', handleMessageDeleted);
      off('conversation_updated', handleConversationEvent);
      off('participant_joined', handleConversationEvent);
      off('participant_left', handleConversationEvent);
    };
  }, [
    socket,
    on,
    off,
    handleMessageReceived,
    handleMessageEdited,
    handleMessageDeleted,
    handleMessageReaction,
    handleConversationEvent,
    handleTypingIndicator,
  ]);

  // Cleanup typing timeouts on unmount
  useEffect(() => {
    const currentTimeoutRef = typingTimeoutRef.current;
    return () => {
      currentTimeoutRef.forEach(timeout => clearTimeout(timeout));
      currentTimeoutRef.clear();
    };
  }, []);

  // ============================================================================
  // RETURN INTERFACE
  // ============================================================================

  return {
    // Connection management
    joinConversation,
    leaveConversation,

    // Typing indicators
    startTyping,
    stopTyping,
    typingUsers,

    // Utility
    getTypingUsersForConversation: (conversationId: string) =>
      typingUsers.filter(user => user.conversationId === conversationId),
  };
}

export type MessagingSocketHookReturn = ReturnType<typeof useMessagingSocket>;
