'use client';

import {
  UseMutationResult,
  UseQueryResult,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';

import { httpDelete, httpGet, httpPost, httpPut } from '@/lib/api';
import { LogCategory, logger } from '@/lib/logger';
import type {
  CreatePostFormData,
} from '@/lib/validations/social';
import type {
  CreatePostRequestDto,
  PostListResponseDto,
  PostMediaItemDto,
  PostReactionsResponseDto,
  PostResponseDto,
  PostVisibilityDto,
  QuotePostDto,
  TrendingHashtagsResponseDto,
} from '@app/common/client';
import { ModerationDetailsResponseDto } from '@app/common/client';
import { CommentListResponseDto, CommentResponseDto, CreateCommentDto, ReactionTypeDto } from '@app/common/dto/social';
import { SOCIAL_ROUTES } from '@app/microservices';

// Response types based on our social service DTOs
export interface RelationshipStatusDto {
  userId: string;
  isFollowing: boolean;
  isFollowedBy: boolean;
  isFriend: boolean;
  friendshipDate?: string;
  followDate?: string;
  hasPendingFriendRequest: boolean;
  canSendFriendRequest: boolean;
}

export interface UserWithRelationshipDto {
  id: string;
  slug?: string;
  nickname?: string;
  email: string;
  profilePictureUrl?: string;
  relationshipType: 'FOLLOW' | 'FRIEND';
  relationshipStatus: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  relationshipDate: string;
}

export interface FriendRequestDto {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: string;
  message?: string;
  createdAt: string;
  fromUser?: {
    id: string;
    slug?: string;
    nickname?: string;
    email: string;
    profilePictureUrl?: string;
  };
  toUser?: {
    id: string;
    slug?: string;
    nickname?: string;
    email: string;
    profilePictureUrl?: string;
  };
}

export interface SocialStatsDto {
  userId: string;
  friendsCount: number;
  followersCount: number;
  followingCount: number;
  updatedAt: string;
}

export interface FriendSuggestionDto {
  id: string;
  nickname?: string;
  email: string;
  profilePictureUrl?: string;
  mutualFriendsCount: number;
  suggestionScore: number;
  suggestionReasons: string[];
  location?: string;
}

export interface FriendSuggestionsDto {
  suggestions: FriendSuggestionDto[];
  totalCount: number;
  lastUpdated: string;
}

/**
 * Get relationship status with another user
 */
export function useRelationshipStatus(
  targetUserId: string,
  enabled = true,
): UseQueryResult<RelationshipStatusDto, Error> {
  return useQuery({
    queryKey: ['social', 'relationship', targetUserId],
    queryFn: () =>
      httpGet<RelationshipStatusDto>(
        SOCIAL_ROUTES.getRelationshipStatus.replace(':userId', targetUserId),
      ),
    enabled: enabled && !!targetUserId,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Send friend request mutation
 */
export function useSendFriendRequest(): UseMutationResult<
  unknown,
  Error,
  { userId: string; message?: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      message,
    }: { userId: string; message?: string }) =>
      httpPost(
        `${SOCIAL_ROUTES.sendFriendRequest.replace(':userId', userId)}`,
        { message },
      ),

    onSuccess: (_, variables) => {
      // Invalidate relationship status
      queryClient.invalidateQueries({
        queryKey: ['social', 'relationship', variables.userId],
      });
      queryClient.invalidateQueries({
        queryKey: ['social', 'friend-requests'],
      });

      toast.success('Friend request sent successfully!');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to send friend request';
      toast.error(errorMessage);
    },
  });
}

/**
 * Accept friend request mutation
 */
export function useAcceptFriendRequest(): UseMutationResult<
  unknown,
  Error,
  { requestId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ requestId }: { requestId: string }) =>
      httpPut(
        `${SOCIAL_ROUTES.acceptFriendRequest.replace(':requestId', requestId)}`,
      ),

    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({
        queryKey: ['social', 'friend-requests'],
      });
      queryClient.invalidateQueries({ queryKey: ['social', 'friends'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'relationship'] });

      toast.success('Friend request accepted!');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to accept friend request';
      toast.error(errorMessage);
    },
  });
}

/**
 * Decline friend request mutation
 */
export function useDeclineFriendRequest(): UseMutationResult<
  unknown,
  Error,
  { requestId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ requestId }: { requestId: string }) =>
      httpPut(
        `${SOCIAL_ROUTES.declineFriendRequest.replace(':requestId', requestId)}`,
      ),

    onSuccess: () => {
      // Invalidate friend requests
      queryClient.invalidateQueries({
        queryKey: ['social', 'friend-requests'],
      });

      toast.success('Friend request declined');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to decline friend request';
      toast.error(errorMessage);
    },
  });
}

/**
 * Cancel friend request mutation
 */
export function useCancelFriendRequest(): UseMutationResult<
  unknown,
  Error,
  { requestId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ requestId }: { requestId: string }) =>
      httpDelete(
        `${SOCIAL_ROUTES.cancelFriendRequest.replace(':requestId', requestId)}`,
      ),

    onSuccess: () => {
      // Invalidate friend requests and relationship status
      queryClient.invalidateQueries({
        queryKey: ['social', 'friend-requests'],
      });
      queryClient.invalidateQueries({ queryKey: ['social', 'relationship'] });

      toast.success('Friend request cancelled');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to cancel friend request';
      toast.error(errorMessage);
    },
  });
}

export function useRemoveFriend(): UseMutationResult<
  unknown,
  Error,
  { friendId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ friendId }: { friendId: string }) =>
      httpDelete(
        `${SOCIAL_ROUTES.unfriendUser.replace(':friendId', friendId)}`,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['social', 'friends'],
      });
      queryClient.invalidateQueries({
        queryKey: ['social', 'relationship', variables.friendId],
      });
      queryClient.invalidateQueries({ queryKey: ['social', 'stats'] });

      toast.success('Friend removed successfully');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to remove friend';
      toast.error(errorMessage);
    },
  });
}

/**
 * Follow user mutation
 */
export function useFollowUser(): UseMutationResult<
  unknown,
  Error,
  { userId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId }: { userId: string }) =>
      httpPost(`${SOCIAL_ROUTES.followUser.replace(':userId', userId)}`),

    onSuccess: (_, variables) => {
      // Invalidate relationship status and following lists
      queryClient.invalidateQueries({
        queryKey: ['social', 'relationship', variables.userId],
      });
      queryClient.invalidateQueries({ queryKey: ['social', 'following'] });

      toast.success('Now following user!');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to follow user';
      toast.error(errorMessage);
    },
  });
}

/**
 * Unfollow user mutation
 */
export function useUnfollowUser(): UseMutationResult<
  unknown,
  Error,
  { userId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId }: { userId: string }) =>
      httpDelete(`${SOCIAL_ROUTES.unfollowUser.replace(':userId', userId)}`),

    onSuccess: (_, variables) => {
      // Invalidate relationship status and following lists
      queryClient.invalidateQueries({
        queryKey: ['social', 'relationship', variables.userId],
      });
      queryClient.invalidateQueries({ queryKey: ['social', 'following'] });

      toast.success('Unfollowed user');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to unfollow user';
      toast.error(errorMessage);
    },
  });
}

/**
 * Get user's friends list
 */
export function useFriends(
  userId?: string,
  enabled = true,
): UseQueryResult<UserWithRelationshipDto[], Error> {
  return useQuery({
    queryKey: ['social', 'friends', userId],
    queryFn: () =>
      httpGet<UserWithRelationshipDto[]>(
        `${SOCIAL_ROUTES.getFriends.replace(':userId', userId || 'me')}`,
      ),
    enabled: enabled && !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get user's followers list
 */
export function useFollowers(
  userId?: string,
  enabled = true,
): UseQueryResult<UserWithRelationshipDto[], Error> {
  return useQuery({
    queryKey: ['social', 'followers', userId],
    queryFn: () =>
      httpGet<UserWithRelationshipDto[]>(
        `${SOCIAL_ROUTES.getFollowers.replace(':userId', userId || 'me')}`,
      ),
    enabled: enabled && !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get user's following list
 */
export function useFollowing(
  userId?: string,
  enabled = true,
): UseQueryResult<UserWithRelationshipDto[], Error> {
  return useQuery({
    queryKey: ['social', 'following', userId],
    queryFn: () =>
      httpGet<UserWithRelationshipDto[]>(
        `${SOCIAL_ROUTES.getFollowing.replace(':userId', userId || 'me')}`,
      ),
    enabled: enabled && !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get received friend requests
 */
export function useReceivedFriendRequests(
  enabled = true,
): UseQueryResult<FriendRequestDto[], Error> {
  return useQuery({
    queryKey: ['social', 'friend-requests', 'received'],
    queryFn: () =>
      httpGet<FriendRequestDto[]>(SOCIAL_ROUTES.getReceivedFriendRequests),
    enabled,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get sent friend requests
 */
export function useSentFriendRequests(
  enabled = true,
): UseQueryResult<FriendRequestDto[], Error> {
  return useQuery({
    queryKey: ['social', 'friend-requests', 'sent'],
    queryFn: () =>
      httpGet<FriendRequestDto[]>(SOCIAL_ROUTES.getSentFriendRequests),
    enabled,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get social stats
 */
export function useSocialStats(
  userId?: string,
  enabled = true,
): UseQueryResult<SocialStatsDto, Error> {
  return useQuery({
    queryKey: ['social', 'stats', userId],
    queryFn: () =>
      httpGet<SocialStatsDto>(
        `${SOCIAL_ROUTES.getSocialStats.replace(':userId', userId || 'me')}`,
      ),
    enabled: enabled && !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get friend suggestions for current user
 */
export function useFriendSuggestions(
  enabled = true,
): UseQueryResult<FriendSuggestionsDto, Error> {
  return useQuery({
    queryKey: ['social', 'friend-suggestions'],
    queryFn: () =>
      httpGet<FriendSuggestionsDto>(SOCIAL_ROUTES.getFriendSuggestions),
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

// ============================================================================
// SOCIAL CONTENT HOOKS (Posts, Comments, Reactions)
// ============================================================================

/**
 * Create post mutation
 */
export function useCreatePost(): UseMutationResult<
  PostResponseDto,
  Error,
  CreatePostFormData
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePostFormData) => {
      // Convert CreatePostFormData to CreatePostRequestDto format
      const requestDto: CreatePostRequestDto = {
        content: data.content,
        visibility: data.visibility as PostVisibilityDto,
        allowComments: data.allowComments,
        hashtags: data.hashtags,
        taggedUserIds: data.taggedUserIds,
        mentionedUserIds: data.mentionedUserIds,
        media: data.media as PostMediaItemDto[],
      };
      return httpPost<PostResponseDto>(SOCIAL_ROUTES.posts, requestDto);
    },

    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['social', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });
    },
  });
}

/**
 * Get single post
 */
export function usePost(
  postId?: string,
  enabled = true,
): UseQueryResult<PostResponseDto, Error> {
  return useQuery({
    queryKey: ['social', 'posts', postId],
    queryFn: () =>
      httpGet<PostResponseDto>(SOCIAL_ROUTES.postById.replace(':id', postId!)),
    enabled: enabled && !!postId,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get user posts
 */
export function useUserPosts(
  userId?: string,
  enabled = true,
): UseQueryResult<PostListResponseDto, Error> {
  return useQuery({
    queryKey: ['social', 'user-posts', userId],
    queryFn: () =>
      httpGet<PostListResponseDto>(
        SOCIAL_ROUTES.userPosts.replace(':userId', userId!),
      ),
    enabled: enabled && !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get personalized feed
 */
export function useFeed(
  feedType: 'FOR_YOU' | 'FOLLOWING' = 'FOR_YOU',
  enabled = true,
): UseQueryResult<PostListResponseDto, Error> {
  return useQuery({
    queryKey: ['social', 'feed', feedType],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (feedType) {
        params.append('feedType', feedType);
      }

      const url = `${SOCIAL_ROUTES.feed}${params.toString() ? `?${params.toString()}` : ''}`;
      const data = await httpGet<PostListResponseDto>(url);

      if (data?.posts && process.env.NODE_ENV === 'development') {
        data.posts.forEach((post, index: number) => {
          logger.info(LogCategory.API, `📋 Post ${index + 1} (${feedType}):`, {
            id: post.id,
            myReaction: post.myReaction,
            reactionsCount: post.reactionsCount,
            content: post.content?.substring(0, 50) + '...',
          });
        });
      }

      return data;
    },
    enabled,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Delete post mutation
 */
export function useDeletePost(): UseMutationResult<
  unknown,
  Error,
  { postId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId }: { postId: string }) =>
      httpDelete(SOCIAL_ROUTES.postById.replace(':id', postId)),

    onSuccess: (_, variables) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['social', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });
      // Remove the specific post from cache
      queryClient.removeQueries({
        queryKey: ['social', 'posts', variables.postId],
      });

      toast.success('Post deleted successfully');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to delete post';
      toast.error(errorMessage);
    },
  });
}

/**
 * Admin delete post mutation (bypasses author check)
 */
export function useAdminDeletePost(): UseMutationResult<
  unknown,
  Error,
  { postId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId }: { postId: string }) =>
      httpDelete(SOCIAL_ROUTES.adminPostById.replace(':id', postId)),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['social', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });
      queryClient.removeQueries({
        queryKey: ['social', 'posts', variables.postId],
      });

      toast.success('Post deleted successfully');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to delete post';
      toast.error(errorMessage);
    },
  });
}

/**
 * Share post mutation (reshare)
 */
export function useSharePost(): UseMutationResult<
  PostResponseDto,
  Error,
  { postId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId }: { postId: string }) =>
      httpPost<PostResponseDto>(SOCIAL_ROUTES.sharePost.replace(':id', postId)),

    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['social', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });

      toast.success('Post shared successfully!');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to share post';
      toast.error(errorMessage);
    },
  });
}

/**
 * Quote post mutation
 */
export function useQuotePost(): UseMutationResult<
  PostResponseDto,
  Error,
  QuotePostDto & { postId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId, ...data }: QuotePostDto & { postId: string }) =>
      httpPost<PostResponseDto>(
        SOCIAL_ROUTES.quotePost.replace(':id', postId),
        data,
      ),

    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['social', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'user-posts'] });

      toast.success('Post quoted successfully!');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to quote post';
      toast.error(errorMessage);
    },
  });
}

/**
 * Create comment mutation
 */
export function useCreateComment(): UseMutationResult<
  CommentResponseDto,
  Error,
  CreateCommentDto & { postId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId, ...data }: CreateCommentDto & { postId: string }) =>
      httpPost<CommentResponseDto>(
        SOCIAL_ROUTES.createComment.replace(':id', postId),
        data,
      ),

    onSuccess: (_, variables) => {
      // Invalidate comments for this post
      queryClient.invalidateQueries({
        queryKey: ['social', 'comments', variables.postId],
      });
      // Invalidate the post to update comment count
      queryClient.invalidateQueries({
        queryKey: ['social', 'posts', variables.postId],
      });

      toast.success('Comment added successfully!');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to add comment';
      toast.error(errorMessage);
    },
  });
}

/**
 * Get comments for a post
 */
export function useComments(
  postId?: string,
  enabled = true,
): UseQueryResult<CommentListResponseDto, Error> {
  return useQuery({
    queryKey: ['social', 'comments', postId],
    queryFn: () =>
      httpGet<CommentListResponseDto>(
        SOCIAL_ROUTES.listComments.replace(':id', postId!),
      ),
    enabled: enabled && !!postId,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get replies for a specific comment
 */
export function useReplies(
  postId?: string,
  parentCommentId?: string,
  enabled = true,
): UseQueryResult<CommentListResponseDto, Error> {
  return useQuery({
    queryKey: ['social', 'comments', postId, 'replies', parentCommentId],
    queryFn: () =>
      httpGet<CommentListResponseDto>(
        `${SOCIAL_ROUTES.listComments.replace(':id', postId!)}?parentCommentId=${parentCommentId}`,
      ),
    enabled: enabled && !!postId && !!parentCommentId,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Delete comment mutation
 */
export function useDeleteComment(): UseMutationResult<
  unknown,
  Error,
  { commentId: string; postId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ commentId }: { commentId: string; postId: string }) =>
      httpDelete(SOCIAL_ROUTES.deleteComment.replace(':commentId', commentId)),

    onSuccess: (_, variables) => {
      // Invalidate comments for this post
      queryClient.invalidateQueries({
        queryKey: ['social', 'comments', variables.postId],
      });
      // Invalidate the post to update comment count
      queryClient.invalidateQueries({
        queryKey: ['social', 'posts', variables.postId],
      });

      toast.success('Comment deleted successfully');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to delete comment';
      toast.error(errorMessage);
    },
  });
}

/**
 * Add reaction to post mutation
 */
export function useAddPostReaction(): UseMutationResult<
  unknown,
  Error,
  { postId: string; reactionType: ReactionTypeDto }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      postId,
      reactionType,
    }: {
      postId: string;
      reactionType: ReactionTypeDto;
    }) => {
      const url = SOCIAL_ROUTES.addPostReaction.replace(':id', postId);
      logger.info(LogCategory.API, '🌐 API Call: Adding reaction', {
        url,
        postId,
        reactionType,
      });
      return httpPost(url, { reactionType });
    },

    onMutate: async ({ postId, reactionType }) => {
      logger.info(LogCategory.API, '🚀 useAddPostReaction onMutate:', {
        postId,
        reactionType,
      });

      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({ queryKey: ['social', 'feed'] });
      await queryClient.cancelQueries({ queryKey: ['social', 'posts'] });

      // Snapshot the previous value
      const previousFeed = queryClient.getQueryData(['social', 'feed']);
      logger.info(LogCategory.API, '📸 Previous feed data:', previousFeed);

      // Optimistically update the feed
      queryClient.setQueryData(
        ['social', 'feed'],
        (old: PostListResponseDto | undefined) => {
          logger.info(LogCategory.API, '🔄 Old feed data:', old);
          if (!old?.posts) {
            logger.info(LogCategory.API, '❌ No posts in old data');
            return old;
          }

          const updatedData = {
            ...old,
            posts: old.posts.map(post => {
              if (post.id === postId) {
                const updatedPost = {
                  ...post,
                  myReaction: reactionType,
                  reactionsCount: post.myReaction
                    ? post.reactionsCount
                    : post.reactionsCount + 1,
                };
                logger.info(LogCategory.API, '✅ Updated post:', updatedPost);
                return updatedPost;
              }
              return post;
            }),
          };

          logger.info(LogCategory.API, '📤 New feed data:', updatedData);
          return updatedData;
        },
      );

      // Return a context object with the snapshotted value
      return { previousFeed };
    },

    onError: (err, variables, context) => {
      logger.error(LogCategory.API, '❌ useAddPostReaction onError:', err);
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousFeed) {
        logger.info(LogCategory.API, '🔄 Rolling back to previous feed data');
        queryClient.setQueryData(['social', 'feed'], context.previousFeed);
      }
      const errorMessage = err.message || 'Failed to add reaction';
      toast.error(errorMessage);
    },

    onSuccess: (data, variables) => {
      logger.info(LogCategory.API, '✅ useAddPostReaction onSuccess:', {
        data,
        variables,
      });
    },

    onSettled: () => {
      logger.info(
        LogCategory.API,
        '🏁 useAddPostReaction onSettled - invalidating queries',
      );
      // Always refetch after error or success to ensure we have the latest data
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'posts'] });
    },
  });
}

/**
 * Remove reaction from post mutation
 */
export function useRemovePostReaction(): UseMutationResult<
  unknown,
  Error,
  { postId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId }: { postId: string }) => {
      const url = SOCIAL_ROUTES.removePostReaction.replace(':id', postId);
      logger.info(LogCategory.API, '🌐 API Call: Removing reaction', {
        url,
        postId,
      });
      return httpDelete(url);
    },

    onMutate: async ({ postId }) => {
      logger.info(LogCategory.API, '🚀 useRemovePostReaction onMutate:', {
        postId,
      });

      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({ queryKey: ['social', 'feed'] });
      await queryClient.cancelQueries({ queryKey: ['social', 'posts'] });

      // Snapshot the previous value
      const previousFeed = queryClient.getQueryData(['social', 'feed']);
      logger.info(
        LogCategory.API,
        '📸 Previous feed data (remove):',
        previousFeed,
      );

      // Optimistically update the feed
      queryClient.setQueryData(
        ['social', 'feed'],
        (old: PostListResponseDto | undefined) => {
          logger.info(LogCategory.API, '🔄 Old feed data (remove):', old);
          if (!old?.posts) {
            logger.info(LogCategory.API, '❌ No posts in old data (remove)');
            return old;
          }

          const updatedData = {
            ...old,
            posts: old.posts.map(post => {
              if (post.id === postId) {
                const updatedPost = {
                  ...post,
                  myReaction: undefined,
                  reactionsCount: Math.max(0, post.reactionsCount - 1),
                };
                logger.info(
                  LogCategory.API,
                  '✅ Updated post (remove):',
                  updatedPost,
                );
                return updatedPost;
              }
              return post;
            }),
          };

          logger.info(
            LogCategory.API,
            '📤 New feed data (remove):',
            updatedData,
          );
          return updatedData;
        },
      );

      // Return a context object with the snapshotted value
      return { previousFeed };
    },

    onError: (err, variables, context) => {
      logger.error(LogCategory.API, '❌ useRemovePostReaction onError:', err);
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousFeed) {
        logger.info(
          LogCategory.API,
          '🔄 Rolling back to previous feed data (remove)',
        );
        queryClient.setQueryData(['social', 'feed'], context.previousFeed);
      }
      const errorMessage = err.message || 'Failed to remove reaction';
      toast.error(errorMessage);
    },

    onSuccess: (data, variables) => {
      logger.info(LogCategory.API, '✅ useRemovePostReaction onSuccess:', {
        data,
        variables,
      });
    },

    onSettled: () => {
      logger.info(
        LogCategory.API,
        '🏁 useRemovePostReaction onSettled - invalidating queries',
      );
      // Always refetch after error or success to ensure we have the latest data
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'posts'] });
    },
  });
}

/**
 * Add reaction to comment mutation
 */
export function useAddCommentReaction(): UseMutationResult<
  unknown,
  Error,
  { commentId: string; reactionType: ReactionTypeDto; postId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      commentId,
      reactionType,
    }: {
      commentId: string;
      reactionType: ReactionTypeDto;
      postId: string;
    }) =>
      httpPost(SOCIAL_ROUTES.addCommentReaction.replace(':id', commentId), {
        reactionType,
      }),

    onSuccess: (_, variables) => {
      // Invalidate comments for this post
      queryClient.invalidateQueries({
        queryKey: ['social', 'comments', variables.postId],
      });
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to add reaction';
      toast.error(errorMessage);
    },
  });
}

/**
 * Remove reaction from comment mutation
 */
export function useRemoveCommentReaction(): UseMutationResult<
  unknown,
  Error,
  { commentId: string; postId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ commentId }: { commentId: string; postId: string }) =>
      httpDelete(SOCIAL_ROUTES.removeCommentReaction.replace(':id', commentId)),

    onSuccess: (_, variables) => {
      // Invalidate comments for this post
      queryClient.invalidateQueries({
        queryKey: ['social', 'comments', variables.postId],
      });
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to remove reaction';
      toast.error(errorMessage);
    },
  });
}

/**
 * Get detailed post reactions
 */
export function usePostReactions(
  postId?: string,
  enabled = true,
): UseQueryResult<PostReactionsResponseDto, Error> {
  return useQuery({
    queryKey: ['social', 'post-reactions', postId],
    queryFn: () =>
      httpGet<PostReactionsResponseDto>(
        SOCIAL_ROUTES.getPostReactions.replace(':id', postId!),
      ),
    enabled: enabled && !!postId,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 2 * 60 * 1000, // 2 minutes
  });
}

// Combined return type for convenience (relationships only)
type UseSocialApiReturn = {
  sendFriendRequest: UseMutationResult<
    unknown,
    Error,
    { userId: string; message?: string }
  >;
  acceptFriendRequest: UseMutationResult<unknown, Error, { requestId: string }>;
  declineFriendRequest: UseMutationResult<
    unknown,
    Error,
    { requestId: string }
  >;
  cancelFriendRequest: UseMutationResult<unknown, Error, { requestId: string }>;
  followUser: UseMutationResult<unknown, Error, { userId: string }>;
  unfollowUser: UseMutationResult<unknown, Error, { userId: string }>;
  isLoading: boolean;
  isSendingFriendRequest: boolean;
  isProcessingFriendRequest: boolean;
  isFollowingUser: boolean;
};

// Combined return type for social content operations
type UseSocialContentApiReturn = {
  createPost: UseMutationResult<PostResponseDto, Error, CreatePostFormData>;
  deletePost: UseMutationResult<unknown, Error, { postId: string }>;
  sharePost: UseMutationResult<PostResponseDto, Error, { postId: string }>;
  quotePost: UseMutationResult<
    PostResponseDto,
    Error,
    QuotePostDto & { postId: string }
  >;
  createComment: UseMutationResult<
    CommentResponseDto,
    Error,
    CreateCommentDto & { postId: string }
  >;
  deleteComment: UseMutationResult<
    unknown,
    Error,
    { commentId: string; postId: string }
  >;
  addPostReaction: UseMutationResult<
    unknown,
    Error,
    { postId: string; reactionType: ReactionTypeDto }
  >;
  removePostReaction: UseMutationResult<unknown, Error, { postId: string }>;
  addCommentReaction: UseMutationResult<
    unknown,
    Error,
    { commentId: string; reactionType: ReactionTypeDto; postId: string }
  >;
  removeCommentReaction: UseMutationResult<
    unknown,
    Error,
    { commentId: string; postId: string }
  >;
  isLoading: boolean;
  isCreatingPost: boolean;
  isProcessingPost: boolean;
  isProcessingComment: boolean;
  isProcessingReaction: boolean;
};

/**
 * Combined social API hook for convenience
 */
export function useSocialApi(): UseSocialApiReturn {
  const sendFriendRequest = useSendFriendRequest();
  const acceptFriendRequest = useAcceptFriendRequest();
  const declineFriendRequest = useDeclineFriendRequest();
  const cancelFriendRequest = useCancelFriendRequest();
  const followUser = useFollowUser();
  const unfollowUser = useUnfollowUser();

  return {
    // Mutations
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    cancelFriendRequest,
    followUser,
    unfollowUser,

    // Loading states
    isLoading:
      sendFriendRequest.isPending ||
      acceptFriendRequest.isPending ||
      declineFriendRequest.isPending ||
      cancelFriendRequest.isPending ||
      followUser.isPending ||
      unfollowUser.isPending,
    isSendingFriendRequest: sendFriendRequest.isPending,
    isProcessingFriendRequest:
      acceptFriendRequest.isPending ||
      declineFriendRequest.isPending ||
      cancelFriendRequest.isPending,
    isFollowingUser: followUser.isPending || unfollowUser.isPending,
  };
}

/**
 * Combined social content API hook for convenience
 */
export function useSocialContentApi(): UseSocialContentApiReturn {
  const createPost = useCreatePost();
  const deletePost = useDeletePost();
  const sharePost = useSharePost();
  const quotePost = useQuotePost();
  const createComment = useCreateComment();
  const deleteComment = useDeleteComment();
  const addPostReaction = useAddPostReaction();
  const removePostReaction = useRemovePostReaction();
  const addCommentReaction = useAddCommentReaction();
  const removeCommentReaction = useRemoveCommentReaction();

  return {
    // Mutations
    createPost,
    deletePost,
    sharePost,
    quotePost,
    createComment,
    deleteComment,
    addPostReaction,
    removePostReaction,
    addCommentReaction,
    removeCommentReaction,

    // Loading states
    isLoading:
      createPost.isPending ||
      deletePost.isPending ||
      sharePost.isPending ||
      quotePost.isPending ||
      createComment.isPending ||
      deleteComment.isPending ||
      addPostReaction.isPending ||
      removePostReaction.isPending ||
      addCommentReaction.isPending ||
      removeCommentReaction.isPending,
    isCreatingPost: createPost.isPending,
    isProcessingPost:
      deletePost.isPending || sharePost.isPending || quotePost.isPending,
    isProcessingComment: createComment.isPending || deleteComment.isPending,
    isProcessingReaction:
      addPostReaction.isPending ||
      removePostReaction.isPending ||
      addCommentReaction.isPending ||
      removeCommentReaction.isPending,
  };
}

// ============================================================
// Hashtag Hooks
// ============================================================

/**
 * Get trending hashtags
 */
export function useTrendingHashtags(
  limit = 10,
): UseQueryResult<TrendingHashtagsResponseDto, Error> {
  return useQuery({
    queryKey: ['social', 'hashtags', 'trending', limit],
    queryFn: () =>
      httpGet<TrendingHashtagsResponseDto>(
        `/social/hashtags/trending?limit=${limit}`,
      ),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get posts by hashtag with infinite query support
 */
export function usePostsByHashtag(
  hashtag: string,
  limit = 20,
): UseQueryResult<PostListResponseDto, Error> {
  return useQuery({
    queryKey: ['social', 'hashtags', 'posts', hashtag, limit],
    queryFn: () =>
      httpGet<PostListResponseDto>(
        `/social/hashtags/${encodeURIComponent(hashtag)}/posts?limit=${limit}`,
      ),
    enabled: !!hashtag,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

// ============================================================
// Moderation Hooks
// ============================================================

/**
 * Get moderation details by content ID
 */
export function useModerationDetails(
  contentId: string,
  enabled = true,
): UseQueryResult<ModerationDetailsResponseDto, Error> {
  return useQuery({
    queryKey: ['social', 'moderation', contentId],
    queryFn: async () => {
      const response = await httpGet<ModerationDetailsResponseDto>(
        `/social/moderation/${contentId}`,
      );
      return response;
    },
    enabled: enabled && !!contentId,
    staleTime: 1000 * 60 * 10, // 10 minutes - moderation details don't change often
    retry: false, // Don't retry if moderation record doesn't exist
  });
}

// ============================================================
// Tag Approval Hooks
// ============================================================

/**
 * Approve a tag - User gives consent to be tagged in a post
 */
export function useApproveTag(): UseMutationResult<
  unknown,
  Error,
  { postId: string; tagId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId, tagId }) => {
      const url = SOCIAL_ROUTES.approveTag
        .replace(':postId', postId)
        .replace(':tagId', tagId);
      return httpPost(url, {});
    },

    onSuccess: () => {
      // Invalidate pending tagged posts
      queryClient.invalidateQueries({ queryKey: ['social', 'posts', 'pending-tags'] });
      // Invalidate feed to show updated post
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'posts'] });

      toast.success('Tag Approved', {
        description: 'You have approved being tagged in this post',
      });
    },

    onError: (error) => {
      logger.error(LogCategory.API, 'Failed to approve tag', error);
      toast.error('Failed to Approve Tag', {
        description: error.message || 'Please try again',
      });
    },
  });
}

/**
 * Reject a tag - User refuses consent to be tagged in a post
 */
export function useRejectTag(): UseMutationResult<
  unknown,
  Error,
  { postId: string; tagId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId, tagId }) => {
      const url = SOCIAL_ROUTES.rejectTag
        .replace(':postId', postId)
        .replace(':tagId', tagId);
      return httpPost(url, {});
    },

    onSuccess: () => {
      // Invalidate pending tagged posts
      queryClient.invalidateQueries({ queryKey: ['social', 'posts', 'pending-tags'] });
      // Invalidate feed
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['social', 'posts'] });

      toast.success('Tag Declined', {
        description: 'You have declined being tagged in this post',
      });
    },

    onError: (error) => {
      logger.error(LogCategory.API, 'Failed to reject tag', error);
      toast.error('Failed to Decline Tag', {
        description: error.message || 'Please try again',
      });
    },
  });
}

/**
 * Get posts where current user is tagged and pending approval
 */
export function usePendingTaggedPosts(): UseQueryResult<
  PostResponseDto[],
  Error
> {
  return useQuery({
    queryKey: ['social', 'posts', 'pending-tags'],
    queryFn: () => httpGet<PostResponseDto[]>(SOCIAL_ROUTES.getPendingTaggedPosts),
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

export default useSocialApi;
