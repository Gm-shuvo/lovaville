'use client';

import { httpDelete, httpGet, httpPost, httpPut } from '@/lib/api';
import type {
  CreateDirectConversationForm,
  CreateGroupConversationForm,
  EditMessageForm,
  ReactToMessageForm,
  SendMessageForm
} from '@/types/messaging';
import type {
  ConversationDto,
  ConversationListDto,
  ConversationParticipantDto,
  MessageDto,
  MessageListDto,
} from '@app/common/client';
import {
  UseMutationResult,
  UseQueryResult,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useCompleteUpload } from './useUploadApi';

function useTranslateMessagingError() {
  const t = useTranslations('messaging.errors');

  return (error: Error, fallbackKey: string): string => {
    const errorMap: Record<string, string> = {
      'You must be friends to send messages': 'friendshipRequired',
      'Cannot send message to yourself': 'cannotSendToSelf',
      'User does not accept messages': 'userDoesNotAcceptMessages',
      'User only accepts messages from specific gender identities':
        'genderIdentityRestriction',
      'Unable to verify gender identity. Please complete your profile.':
        'incompleteProfile',
      'Unable to verify message permissions': 'permissionVerificationFailed',
    };

    // Check for partial match for daily limit error
    if (error.message.includes('Daily message limit reached')) {
      return t('dailyLimitReached');
    }

    const translationKey = errorMap[error.message];
    return translationKey ? t(translationKey) : t(fallbackKey);
  };
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const messagingKeys = {
  all: ['messaging'] as const,
  conversations: () => [...messagingKeys.all, 'conversations'] as const,
  conversationList: (filters?: Record<string, unknown>) =>
    [...messagingKeys.conversations(), 'list', filters] as const,
  conversation: (id: string) => [...messagingKeys.conversations(), id] as const,
  messages: (conversationId: string) =>
    [...messagingKeys.conversation(conversationId), 'messages'] as const,
  messageList: (conversationId: string, filters?: Record<string, unknown>) =>
    [...messagingKeys.messages(conversationId), 'list', filters] as const,
  infiniteMessages: (conversationId: string) =>
    [...messagingKeys.messages(conversationId), 'infinite'] as const,
  participants: (conversationId: string) =>
    [...messagingKeys.conversation(conversationId), 'participants'] as const,
  unreadCount: () => [...messagingKeys.all, 'unreadCount'] as const,
};

// ============================================================================
// QUERY HOOKS
// ============================================================================

/**
 * Get conversations list
 */
export function useConversations(
  params: {
    limit?: number;
    cursor?: string;
    type?: 'DIRECT' | 'GROUP';
    search?: string;
  } = {},
  enabled = true,
): UseQueryResult<ConversationListDto, Error> {
  const queryParams = new URLSearchParams();

  if (params.limit) queryParams.append('limit', params.limit.toString());
  if (params.cursor) queryParams.append('cursor', params.cursor);
  if (params.type) queryParams.append('type', params.type);
  if (params.search) queryParams.append('search', params.search);

  const queryString = queryParams.toString();
  const url = `/messaging/conversations${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: messagingKeys.conversationList(params),
    queryFn: () => httpGet<ConversationListDto>(url),
    enabled,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get conversation by ID
 */
export function useConversation(
  conversationId: string,
  enabled = true,
): UseQueryResult<ConversationDto, Error> {
  return useQuery({
    queryKey: messagingKeys.conversation(conversationId),
    queryFn: () => httpGet<ConversationDto>(`/messaging/conversations/${conversationId}`),
    enabled: enabled && !!conversationId,
    staleTime: 60 * 1000, // 1 minute
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get messages for a conversation with infinite scroll
 */
export function useInfiniteMessages(
  conversationId: string,
  params: {
    limit?: number;
  } = {},
  enabled = true,
) {
  const limit = params.limit || 20;

  return useInfiniteQuery({
    queryKey: messagingKeys.infiniteMessages(conversationId),
    queryFn: async ({ pageParam }) => {
      const queryParams = new URLSearchParams();
      queryParams.append('limit', limit.toString());

      if (pageParam) {
        queryParams.append('cursor', pageParam);
      }

      const url = `/messaging/conversations/${conversationId}/messages?${queryParams.toString()}`;
      return httpGet<MessageListDto>(url);
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      // Return the ID of the oldest message in the page as the cursor for the next page
      if (lastPage.messages && lastPage.messages.length > 0) {
        const oldestMessage = lastPage.messages[0]; // Assuming messages are ordered newest first
        return lastPage.hasMore ? oldestMessage.id : undefined;
      }
      return undefined;
    },
    enabled: enabled && !!conversationId,
    staleTime: 10 * 1000, // 10 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get messages for a conversation (regular query - kept for backward compatibility)
 */
export function useMessages(
  conversationId: string,
  params: {
    limit?: number;
    cursor?: string;
    before?: string;
  } = {},
  enabled = true,
): UseQueryResult<MessageListDto, Error> {
  const queryParams = new URLSearchParams();

  if (params.limit) queryParams.append('limit', params.limit.toString());
  if (params.cursor) queryParams.append('cursor', params.cursor);
  if (params.before) queryParams.append('before', params.before);

  const queryString = queryParams.toString();
  const url = `/messaging/conversations/${conversationId}/messages${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: messagingKeys.messageList(conversationId, params),
    queryFn: () => httpGet<MessageListDto>(url),
    enabled: enabled && !!conversationId,
    staleTime: 10 * 1000, // 10 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get conversation participants
 */
export function useConversationParticipants(
  conversationId: string,
  enabled = true,
): UseQueryResult<ConversationParticipantDto[], Error> {
  return useQuery({
    queryKey: messagingKeys.participants(conversationId),
    queryFn: () => httpGet<ConversationParticipantDto[]>(`/messaging/conversations/${conversationId}/participants`),
    enabled: enabled && !!conversationId,
    staleTime: 60 * 1000, // 1 minute
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get unread message count
 */
export function useUnreadMessageCount(
  enabled = true,
): UseQueryResult<{ count: number }, Error> {
  return useQuery({
    queryKey: messagingKeys.unreadCount(),
    queryFn: () => httpGet<{ count: number }>('/messaging/conversations/unread-count'),
    enabled,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// ============================================================================
// MUTATION HOOKS
// ============================================================================

/**
 * Create direct conversation
 */
export function useCreateDirectConversation(): UseMutationResult<
  ConversationDto,
  Error,
  CreateDirectConversationForm
> {
  const queryClient = useQueryClient();
  const translateError = useTranslateMessagingError();

  return useMutation({
    mutationFn: (data: CreateDirectConversationForm) =>
      httpPost<ConversationDto>('/messaging/conversations/direct', data),
    onSuccess: (conversation) => {
      queryClient.invalidateQueries({ queryKey: messagingKeys.conversations() });
      queryClient.setQueryData(
        messagingKeys.conversation(conversation.id),
        conversation,
      );
    },
    onError: (error) => {
      toast.error(translateError(error, 'createConversationFailed'));
    },
  });
}

/**
 * Create group conversation
 */
export function useCreateGroupConversation(): UseMutationResult<
  ConversationDto,
  Error,
  CreateGroupConversationForm
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateGroupConversationForm) =>
      httpPost<ConversationDto>('/messaging/conversations/group', data),
    onSuccess: (conversation) => {
      // Invalidate conversations list
      queryClient.invalidateQueries({ queryKey: messagingKeys.conversations() });

      // Add new conversation to cache
      queryClient.setQueryData(
        messagingKeys.conversation(conversation.id),
        conversation,
      );

      // toast.success(`Group "${conversation.name}" created successfully`);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create group');
    },
  });
}

/**
 * Send message with optional media
 */
export function useSendMessage(): UseMutationResult<
  MessageDto,
  Error,
  SendMessageForm
> {
  const queryClient = useQueryClient();
  const completeUpload = useCompleteUpload();
  const translateError = useTranslateMessagingError();

  return useMutation({
    mutationFn: async (data: SendMessageForm) => {
      let mediaData: Array<{
        fileKey: string;
        url: string;
        filename: string;
        mimeType: string;
        fileSize: number;
        width?: number;
        height?: number;
        duration?: number;
        thumbnail?: string;
        order: number;
      }> = [];

      // Upload media files if provided
      if (data.media && data.media.length > 0) {
        const uploadPromises = data.media.map(async (file, index) => {
          const fileInfo = await completeUpload.mutateAsync({
            file,
            purpose: 'message_media'
          });

          return {
            fileKey: fileInfo.fileKey,
            url: fileInfo.url,
            filename: file.name,
            mimeType: file.type,
            fileSize: file.size,
            ...(file.type.startsWith('image/') && {
              // For images, we could extract dimensions here if needed
            }),
            ...(file.type.startsWith('video/') && {
              // For videos, we could extract duration/dimensions here if needed
            }),
            order: index,
          };
        });

        mediaData = await Promise.all(uploadPromises);
      }

      // Send message with media data
      return httpPost<MessageDto>(`/messaging/conversations/${data.conversationId}/messages`, {
        content: data.content,
        type: data.type,
        replyToId: data.replyToId,
        media: mediaData.length > 0 ? mediaData : undefined,
      });
    },
    onSuccess: (message, variables) => {
      // Invalidate messages list for the conversation
      queryClient.invalidateQueries({
        queryKey: messagingKeys.messages(variables.conversationId)
      });
      queryClient.invalidateQueries({
        queryKey: messagingKeys.infiniteMessages(variables.conversationId)
      });

      // Invalidate conversations list to update last message
      queryClient.invalidateQueries({ queryKey: messagingKeys.conversations() });

      // Update unread count
      queryClient.invalidateQueries({ queryKey: messagingKeys.unreadCount() });
    },
    onError: (error) => {
      toast.error(translateError(error, 'sendMessageFailed'));
    },
  });
}

/**
 * Edit message
 */
export function useEditMessage(): UseMutationResult<
  MessageDto,
  Error,
  EditMessageForm
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: EditMessageForm) =>
      httpPut<MessageDto>(`/messaging/messages/${data.messageId}`, {
        content: data.content,
      }),
    onSuccess: (message) => {
      // Invalidate messages list for the conversation
      queryClient.invalidateQueries({
        queryKey: messagingKeys.messages(message.conversationId)
      });
      queryClient.invalidateQueries({
        queryKey: messagingKeys.infiniteMessages(message.conversationId)
      });

      // Invalidate conversations list to update last message if needed
      queryClient.invalidateQueries({ queryKey: messagingKeys.conversations() });

      // toast.success('Message edited successfully');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to edit message');
    },
  });
}

/**
 * Delete message
 */
export function useDeleteMessage(): UseMutationResult<
  { success: boolean },
  Error,
  string
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (messageId: string) =>
      httpDelete<{ success: boolean }>(`/messaging/messages/${messageId}`),
    onSuccess: () => {
      // Invalidate all message queries since we don't know which conversation
      queryClient.invalidateQueries({ queryKey: messagingKeys.all });

      toast.success('Message deleted successfully');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to delete message');
    },
  });
}

/**
 * React to message
 */
export function useReactToMessage(): UseMutationResult<
  { success: boolean },
  Error,
  ReactToMessageForm
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ReactToMessageForm) =>
      httpPost<{ success: boolean }>(`/messaging/messages/${data.messageId}/reactions`, {
        reactionType: data.reactionType,
      }),
    onSuccess: () => {
      // Invalidate all message queries to refresh reactions
      queryClient.invalidateQueries({ queryKey: messagingKeys.all });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to react to message');
    },
  });
}

/**
 * Remove message reaction
 */
export function useRemoveMessageReaction(): UseMutationResult<
  { success: boolean },
  Error,
  { messageId: string; reactionId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ messageId, reactionId }) =>
      httpDelete<{ success: boolean }>(`/messaging/messages/${messageId}/reactions/${reactionId}`),
    onSuccess: () => {
      // Invalidate all message queries to refresh reactions
      queryClient.invalidateQueries({ queryKey: messagingKeys.all });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to remove reaction');
    },
  });
}

/**
 * Mark messages as read
 */
export function useMarkMessagesRead(): UseMutationResult<
  { success: boolean },
  Error,
  { conversationId: string; lastMessageId?: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ conversationId, lastMessageId }) =>
      httpPost<{ success: boolean }>(`/messaging/conversations/${conversationId}/read`, {
        lastMessageId,
      }),
    onSuccess: () => {
      // Update unread count
      queryClient.invalidateQueries({ queryKey: messagingKeys.unreadCount() });

      // Invalidate conversations list to update unread indicators
      queryClient.invalidateQueries({ queryKey: messagingKeys.conversations() });
    },
    onError: (error) => {
      // Silent fail for read receipts
      console.error('Failed to mark messages as read:', error);
    },
  });
}

/**
 * Add group members
 */
export function useAddGroupMembers(): UseMutationResult<
  ConversationParticipantDto[],
  Error,
  { conversationId: string; userIds: string[] }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ conversationId, userIds }) =>
      httpPost<ConversationParticipantDto[]>(`/messaging/conversations/group/${conversationId}/members`, {
        userIds,
      }),
    onSuccess: (_, variables) => {
      // Invalidate conversation and participants
      queryClient.invalidateQueries({
        queryKey: messagingKeys.conversation(variables.conversationId)
      });
      queryClient.invalidateQueries({
        queryKey: messagingKeys.participants(variables.conversationId)
      });

      // toast.success('Members added successfully');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to add members');
    },
  });
}

/**
 * Remove group member
 */
export function useRemoveGroupMember(): UseMutationResult<
  { success: boolean; message: string },
  Error,
  { conversationId: string; userId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ conversationId, userId }) =>
      httpDelete<{ success: boolean; message: string }>(
        `/messaging/conversations/group/${conversationId}/members/${userId}`
      ),
    onSuccess: (_, variables) => {
      // Invalidate conversation and participants
      queryClient.invalidateQueries({
        queryKey: messagingKeys.conversation(variables.conversationId)
      });
      queryClient.invalidateQueries({
        queryKey: messagingKeys.participants(variables.conversationId)
      });

      // toast.success('Member removed successfully');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to remove member');
    },
  });
}

/**
 * Leave conversation
 */
export function useLeaveConversation(): UseMutationResult<
  { success: boolean; message: string },
  Error,
  string
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (conversationId: string) =>
      httpPost<{ success: boolean; message: string }>(`/messaging/conversations/${conversationId}/leave`),
    onSuccess: (_, conversationId) => {
      // Remove conversation from cache
      queryClient.removeQueries({ queryKey: messagingKeys.conversation(conversationId) });

      // Invalidate conversations list
      queryClient.invalidateQueries({ queryKey: messagingKeys.conversations() });

      // toast.success('Left conversation successfully');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to leave conversation');
    },
  });
}

/**
 * Set typing indicator
 */
export function useSetTypingIndicator(): UseMutationResult<
  { success: boolean },
  Error,
  { conversationId: string; isTyping: boolean }
> {
  return useMutation({
    mutationFn: ({ conversationId, isTyping }) =>
      httpPost<{ success: boolean }>(`/messaging/conversations/${conversationId}/typing`, {
        isTyping,
      }),
    // Silent mutation - no error handling needed for typing indicators
    onError: () => {
      // Silent fail for typing indicators
    },
  });
}
