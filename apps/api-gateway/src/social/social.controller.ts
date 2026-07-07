import {
  ApproveTagDto,
  BaseResponseDto,
  CreateCommentDto,
  CreatePostDto,
  CreatePostRequestDto,
  GetCommentsDto,
  GetFeedDto,
  GetPostByIdDto,
  GetPostsByHashtagDto,
  GetUserPostsDto,
  MicroserviceClient,
  ModerationDetailsResponseDto,
  PostListResponseDto,
  PostReactionsResponseDto,
  PostResponseDto,
  QuotePostDto,
  ReactionTypeDto,
  RejectTagDto,
  RemoveCommentReactionDto,
  RemovePostReactionDto,
  SharePostDto,
  TagApprovalResponseDto,
  TrendingHashtagsResponseDto,
  UserRole,
  WinkCheckResponseDto,
  WinkResponseDto,
  WinksListResponseDto,
} from '@app/common';
import { MICROSERVICE_TOKENS, SOCIAL_PATTERNS } from '@app/microservices';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequiresAuth } from '../auth/decorators/requiresAuth.decorator';
import { RequireRoles } from '../auth/decorators/roles.decorator';

/**
 * Social Controller for API Gateway
 *
 * This controller provides HTTP endpoints that forward requests to the Social microservice.
 * All responses are in the standardized BaseResponseDto format.
 */
@Controller('social')
@RequiresAuth()
export class SocialController {
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    @Inject(MICROSERVICE_TOKENS.SOCIAL_SERVICE)
    private readonly socialService: ClientProxy,
  ) {}

  // ==========================
  // Posts
  // ==========================

  @Post('posts')
  @HttpCode(HttpStatus.CREATED)
  async createPost(
    @Body() body: CreatePostRequestDto,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<PostResponseDto>> {
    const dto: CreatePostDto = { ...body, authorId: userId };
    return await this.microserviceClient.sendAndWrap<PostResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.POST_CREATE,
      dto,
      { operation: 'create post' },
    );
  }

  @Get('posts/:id/reactions')
  @HttpCode(HttpStatus.OK)
  async getPostReactions(
    @Param('id') id: string,
  ): Promise<BaseResponseDto<PostReactionsResponseDto>> {
    const payload: { postId: string } = { postId: id };
    return await this.microserviceClient.sendAndWrap<PostReactionsResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.POST_REACTIONS_GET,
      payload,
      { operation: 'get post reactions' },
    );
  }

  @Post('posts/:id/comments')
  @HttpCode(HttpStatus.CREATED)
  async createComment(
    @Param('id') id: string,
    @Body() body: Omit<CreateCommentDto, 'postId'>,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    const dto: CreateCommentDto = { ...body, postId: id } as CreateCommentDto;
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.COMMENT_CREATE,
      { ...dto, userId },
      { operation: 'create comment' },
    );
  }

  @Get('posts/:id/comments')
  @HttpCode(HttpStatus.OK)
  async listComments(
    @Param('id') id: string,
    @Query('parentCommentId') parentCommentId?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
    @CurrentUser('sub') currentUserId?: string,
  ): Promise<BaseResponseDto<unknown>> {
    const dto: GetCommentsDto = {
      postId: id,
      parentCommentId,
      cursor,
      limit: limit ? parseInt(limit, 10) : undefined,
    } as GetCommentsDto;
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.COMMENTS_LIST,
      { ...dto, currentUserId },
      { operation: 'list comments' },
    );
  }

  @Get('posts/:id')
  @HttpCode(HttpStatus.OK)
  async getPost(
    @Param('id') id: string,
    @CurrentUser('sub') currentUserId: string,
  ): Promise<BaseResponseDto<PostResponseDto>> {
    const dto: GetPostByIdDto = { id };
    return await this.microserviceClient.sendAndWrap<PostResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.POST_GET,
      { ...dto, userId: currentUserId },
      { operation: 'get post' },
    );
  }

  @Get('users/:userId/posts')
  @HttpCode(HttpStatus.OK)
  async getUserPosts(
    @Param('userId') userId: string,
    @CurrentUser('sub') currentUserId: string,
  ): Promise<BaseResponseDto<PostListResponseDto>> {
    const dto: GetUserPostsDto = { userId };
    return await this.microserviceClient.sendAndWrap<PostListResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.POSTS_BY_USER,
      { ...dto, currentUserId },
      { operation: 'get user posts' },
    );
  }

  @Get('feed')
  @HttpCode(HttpStatus.OK)
  async getFeed(
    @CurrentUser('sub') userId: string,
    @Query('feedType') feedType?: 'FOR_YOU' | 'FOLLOWING',
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ): Promise<BaseResponseDto<PostListResponseDto>> {
    const dto: GetFeedDto = {
      feedType,
      cursor,
      limit: limit ? parseInt(limit, 10) : undefined,
    };
    return await this.microserviceClient.sendAndWrap<PostListResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.FEED_GET,
      { ...dto, userId },
      { operation: 'get feed' },
    );
  }

  @Delete('posts/:id')
  @HttpCode(HttpStatus.OK)
  async deletePost(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ message: string }>> {
    const dto: GetPostByIdDto = { id };
    return await this.microserviceClient.sendAndWrap<{ message: string }>(
      this.socialService,
      SOCIAL_PATTERNS.POST_DELETE,
      { ...dto, userId },
      { operation: 'delete post' },
    );
  }

  @Delete('admin/posts/:id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async adminDeletePost(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ message: string }>> {
    const dto: GetPostByIdDto = { id };
    return await this.microserviceClient.sendAndWrap<{ message: string }>(
      this.socialService,
      SOCIAL_PATTERNS.POST_DELETE,
      { ...dto, userId, isAdmin: true },
      { operation: 'admin delete post' },
    );
  }

  @Post('posts/:id/share')
  @HttpCode(HttpStatus.CREATED)
  async sharePost(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<PostResponseDto>> {
    const dto: SharePostDto = { originalPostId: id };
    return await this.microserviceClient.sendAndWrap<PostResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.POST_SHARE,
      { ...dto, userId },
      { operation: 'share post' },
    );
  }

  @Post('posts/:id/quote')
  @HttpCode(HttpStatus.CREATED)
  async quotePost(
    @Param('id') id: string,
    @Body() body: { content: string },
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<PostResponseDto>> {
    const dto: QuotePostDto = { originalPostId: id, content: body.content };
    return await this.microserviceClient.sendAndWrap<PostResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.POST_QUOTE,
      { ...dto, userId },
      { operation: 'quote post' },
    );
  }

  // ==========================
  // Comments
  // ==========================

  @Delete('comments/:commentId')
  @HttpCode(HttpStatus.OK)
  async deleteComment(
    @Param('commentId') commentId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.COMMENT_DELETE,
      { commentId, userId },
      { operation: 'delete comment' },
    );
  }

  // ==========================
  // Reactions
  // ==========================

  @Post('posts/:id/reactions')
  @HttpCode(HttpStatus.OK)
  async addPostReaction(
    @Param('id') id: string,
    @Body() body: { reactionType: ReactionTypeDto },
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.POST_REACTION_ADD,
      { postId: id, reactionType: body.reactionType, userId },
      { operation: 'add post reaction' },
    );
  }

  @Delete('posts/:id/reactions')
  @HttpCode(HttpStatus.OK)
  async removePostReaction(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    const dto: RemovePostReactionDto = { postId: id };
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.POST_REACTION_REMOVE,
      { ...dto, userId },
      { operation: 'remove post reaction' },
    );
  }

  @Post('comments/:commentId/reactions')
  @HttpCode(HttpStatus.OK)
  async addCommentReaction(
    @Param('commentId') commentId: string,
    @Body() body: { reactionType: ReactionTypeDto },
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.COMMENT_REACTION_ADD,
      { commentId, reactionType: body.reactionType, userId },
      { operation: 'add comment reaction' },
    );
  }

  @Delete('comments/:commentId/reactions')
  @HttpCode(HttpStatus.OK)
  async removeCommentReaction(
    @Param('commentId') commentId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    const dto: RemoveCommentReactionDto = { commentId };
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.COMMENT_REACTION_REMOVE,
      { ...dto, userId },
      { operation: 'remove comment reaction' },
    );
  }

  /**
   * Send friend request
   * POST /social/friend-request/:userId
   */
  @Post('friend-request/:userId')
  @HttpCode(HttpStatus.OK)
  async sendFriendRequest(
    @Param('userId') toUserId: string,
    @CurrentUser('sub') fromUserId: string,
    @Body() body?: { message?: string },
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.SEND_FRIEND_REQUEST,
      {
        fromUserId,
        toUserId,
        message: body?.message,
      },
      { operation: 'send friend request' },
    );
  }

  /**
   * Accept friend request
   * PUT /social/friend-request/:requestId/accept
   */
  @Put('friend-request/:requestId/accept')
  @HttpCode(HttpStatus.OK)
  async acceptFriendRequest(
    @Param('requestId') requestId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.ACCEPT_FRIEND_REQUEST,
      {
        requestId,
        userId,
      },
      { operation: 'accept friend request' },
    );
  }

  /**
   * Decline friend request
   * PUT /social/friend-request/:requestId/decline
   */
  @Put('friend-request/:requestId/decline')
  @HttpCode(HttpStatus.OK)
  async declineFriendRequest(
    @Param('requestId') requestId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.DECLINE_FRIEND_REQUEST,
      {
        requestId,
        userId,
      },
      { operation: 'decline friend request' },
    );
  }

  /**
   * Cancel friend request (by sender)
   * DELETE /social/friend-request/:requestId/cancel
   */
  @Delete('friend-request/:requestId/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelFriendRequest(
    @Param('requestId') requestId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.CANCEL_FRIEND_REQUEST,
      {
        requestId,
        userId,
      },
      { operation: 'cancel friend request' },
    );
  }

  /**
   * Follow user
   * POST /social/follow/:userId
   */
  @Post('follow/:userId')
  @HttpCode(HttpStatus.OK)
  async followUser(
    @Param('userId') toUserId: string,
    @CurrentUser('sub') fromUserId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.FOLLOW_USER,
      {
        fromUserId,
        toUserId,
      },
      { operation: 'follow user' },
    );
  }

  /**
   * Unfollow user
   * DELETE /social/follow/:userId
   */
  @Delete('follow/:userId')
  @HttpCode(HttpStatus.OK)
  async unfollowUser(
    @Param('userId') toUserId: string,
    @CurrentUser('sub') fromUserId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.UNFOLLOW_USER,
      {
        fromUserId,
        toUserId,
      },
      { operation: 'unfollow user' },
    );
  }

  @Delete('friends/:friendId')
  @HttpCode(HttpStatus.OK)
  async unfriendUser(
    @Param('friendId') friendId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.UNFRIEND_USER,
      {
        userId,
        friendId,
      },
      { operation: 'unfriend user' },
    );
  }

  /**
   * Get user's friends list
   * GET /social/friends/:userId
   */
  @Get('friends/:userId')
  @HttpCode(HttpStatus.OK)
  async getFriends(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.GET_FRIENDS,
      userId,
      { operation: 'get friends' },
    );
  }

  /**
   * Get user's followers list
   * GET /social/followers/:userId
   */
  @Get('followers/:userId')
  @HttpCode(HttpStatus.OK)
  async getFollowers(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.GET_FOLLOWERS,
      userId,
      { operation: 'get followers' },
    );
  }

  /**
   * Get user's following list
   * GET /social/following/:userId
   */
  @Get('following/:userId')
  @HttpCode(HttpStatus.OK)
  async getFollowing(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.GET_FOLLOWING,
      userId,
      { operation: 'get following' },
    );
  }

  /**
   * Get sent friend requests
   * GET /social/friend-requests/sent
   */
  @Get('friend-requests/sent')
  @HttpCode(HttpStatus.OK)
  async getSentFriendRequests(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.GET_SENT_FRIEND_REQUESTS,
      userId,
      { operation: 'get sent friend requests' },
    );
  }

  /**
   * Get received friend requests
   * GET /social/friend-requests/received
   */
  @Get('friend-requests/received')
  @HttpCode(HttpStatus.OK)
  async getReceivedFriendRequests(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.GET_RECEIVED_FRIEND_REQUESTS,
      userId,
      { operation: 'get received friend requests' },
    );
  }

  /**
   * Get social stats for a user
   * GET /social/stats/:userId
   */
  @Get('stats/:userId')
  @HttpCode(HttpStatus.OK)
  async getSocialStats(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.GET_SOCIAL_STATS,
      userId,
      { operation: 'get social stats' },
    );
  }

  /**
   * Get friend suggestions for current user
   * GET /social/suggestions
   */
  @Get('suggestions')
  @HttpCode(HttpStatus.OK)
  async getFriendSuggestions(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.GET_FRIEND_SUGGESTIONS,
      userId,
      { operation: 'get friend suggestions' },
    );
  }

  /**
   * Get relationship status with another user
   * GET /social/relationship/:userId
   */
  @Get('relationship/:userId')
  @HttpCode(HttpStatus.OK)
  async getRelationshipStatus(
    @Param('userId') targetUserId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<unknown>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.GET_RELATIONSHIP_STATUS,
      {
        userId,
        targetUserId,
      },
      { operation: 'get relationship status' },
    );
  }

  // ==========================
  // Hashtags
  // ==========================

  /**
   * Get trending hashtags
   * GET /social/hashtags/trending
   */
  @Get('hashtags/trending')
  @HttpCode(HttpStatus.OK)
  async getTrendingHashtags(
    @Query('limit') limit?: string,
  ): Promise<BaseResponseDto<TrendingHashtagsResponseDto>> {
    const parsedLimit = limit ? parseInt(limit, 10) : 10;
    const result = await this.microserviceClient.sendAndWrap<
      Array<{ tag: string; count: number }>
    >(
      this.socialService,
      SOCIAL_PATTERNS.HASHTAGS_TRENDING,
      { limit: parsedLimit },
      { operation: 'get trending hashtags' },
    );

    // Transform the result to match the expected DTO structure
    return {
      ...result,
      data: {
        hashtags:
          result.data?.map(hashtag => ({
            tag: hashtag.tag,
            count: hashtag.count,
            trend: 'stable' as const, // For now, we'll default to stable
          })) ?? [],
      },
    };
  }

  /**
   * Get posts by hashtag
   * GET /social/hashtags/:hashtag/posts
   */
  @Get('hashtags/:hashtag/posts')
  @HttpCode(HttpStatus.OK)
  async getPostsByHashtag(
    @Param('hashtag') hashtag: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
    @CurrentUser('sub') currentUserId?: string,
  ): Promise<BaseResponseDto<PostListResponseDto>> {
    const dto: GetPostsByHashtagDto = {
      hashtag: decodeURIComponent(hashtag),
      cursor,
      limit: limit ? parseInt(limit, 10) : 20,
    };

    return await this.microserviceClient.sendAndWrap<PostListResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.POSTS_BY_HASHTAG,
      { ...dto, currentUserId },
      { operation: 'get posts by hashtag' },
    );
  }

  // ==========================
  // Moderation
  // ==========================

  /**
   * Get moderation details by content ID
   * GET /social/moderation/:contentId
   */
  @Get('moderation/:contentId')
  @HttpCode(HttpStatus.OK)
  async getModerationDetails(
    @Param('contentId') contentId: string,
    @CurrentUser('sub') _currentUserId?: string,
  ): Promise<BaseResponseDto<ModerationDetailsResponseDto>> {
    // Try to find moderation record for both post and comment
    let result =
      await this.microserviceClient.sendAndWrap<ModerationDetailsResponseDto>(
        this.socialService,
        SOCIAL_PATTERNS.MODERATION_GET_BY_CONTENT_ID,
        { contentId, contentType: 'post' as const },
        { operation: 'get moderation details for post' },
      );

    // If no moderation record found for post, try comment
    if (!result.success || !result.data) {
      result =
        await this.microserviceClient.sendAndWrap<ModerationDetailsResponseDto>(
          this.socialService,
          SOCIAL_PATTERNS.MODERATION_GET_BY_CONTENT_ID,
          { contentId, contentType: 'comment' as const },
          { operation: 'get moderation details for comment' },
        );
    }

    return result;
  }

  // ==========================
  // Admin Moderation
  // ==========================

  /**
   * Get all pending posts for admin review
   * GET /social/admin/moderation/posts/pending
   */
  @Get('admin/moderation/posts/pending')
  @HttpCode(HttpStatus.OK)
  async getAdminPendingPosts(
    @CurrentUser('sub') _adminUserId: string,
    @Query('limit') limit?: string,
  ): Promise<BaseResponseDto<unknown>> {
    // TODO: Add admin role check here
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.MODERATION_GET_PENDING_POSTS,
      { limit: limit ? parseInt(limit, 10) : 50 },
      { operation: 'get pending posts for admin' },
    );
  }

  /**
   * Approve a post (admin only)
   * PATCH /social/admin/moderation/:moderationId/approve
   */
  @Patch('admin/moderation/:moderationId/approve')
  @HttpCode(HttpStatus.OK)
  async approveContent(
    @Param('moderationId') moderationId: string,
    @CurrentUser('sub') adminUserId: string,
  ): Promise<BaseResponseDto<unknown>> {
    // TODO: Add admin role check here
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.MODERATION_APPROVE_CONTENT,
      { moderationId, adminUserId },
      { operation: 'approve content' },
    );
  }

  /**
   * Reject a post (admin only)
   * PATCH /social/admin/moderation/:moderationId/reject
   */
  @Patch('admin/moderation/:moderationId/reject')
  @HttpCode(HttpStatus.OK)
  async rejectContent(
    @Param('moderationId') moderationId: string,
    @CurrentUser('sub') adminUserId: string,
    @Body() body?: { reason?: string },
  ): Promise<BaseResponseDto<unknown>> {
    // TODO: Add admin role check here
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.MODERATION_REJECT_CONTENT,
      { moderationId, adminUserId, reason: body?.reason },
      { operation: 'reject content' },
    );
  }

  // ==========================
  // Tag Approval
  // ==========================

  /**
   * Approve a tag - User gives consent to be tagged
   * POST /social/posts/:postId/tags/:tagId/approve
   */
  @Post('posts/:postId/tags/:tagId/approve')
  @HttpCode(HttpStatus.OK)
  async approveTag(
    @Param('postId') postId: string,
    @Param('tagId') tagId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<TagApprovalResponseDto>> {
    const dto: ApproveTagDto = { postId, tagId };
    return await this.microserviceClient.sendAndWrap<TagApprovalResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.TAG_APPROVE,
      { ...dto, userId },
      { operation: 'approve tag' },
    );
  }

  /**
   * Reject a tag - User refuses consent to be tagged
   * POST /social/posts/:postId/tags/:tagId/reject
   */
  @Post('posts/:postId/tags/:tagId/reject')
  @HttpCode(HttpStatus.OK)
  async rejectTag(
    @Param('postId') postId: string,
    @Param('tagId') tagId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<TagApprovalResponseDto>> {
    const dto: RejectTagDto = { postId, tagId };
    return await this.microserviceClient.sendAndWrap<TagApprovalResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.TAG_REJECT,
      { ...dto, userId },
      { operation: 'reject tag' },
    );
  }

  /**
   * Get posts where user is tagged and pending approval
   * GET /social/posts/pending-tags
   */
  @Get('posts/pending-tags')
  @HttpCode(HttpStatus.OK)
  async getPendingTaggedPosts(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<PostResponseDto[]>> {
    return await this.microserviceClient.sendAndWrap<PostResponseDto[]>(
      this.socialService,
      SOCIAL_PATTERNS.POSTS_PENDING_TAGS,
      { userId },
      { operation: 'get pending tagged posts' },
    );
  }

  @Post('winks/:toUserId')
  @HttpCode(HttpStatus.CREATED)
  async sendWink(
    @Param('toUserId') toUserId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<WinkResponseDto>> {
    return await this.microserviceClient.sendAndWrap<WinkResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.WINK_SEND,
      { fromUserId: userId, sendWinkDto: { toUserId } },
      { operation: 'send wink' },
    );
  }

  @Delete('winks/:winkId')
  @HttpCode(HttpStatus.OK)
  async deleteWink(
    @Param('winkId') winkId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    return await this.microserviceClient.sendAndWrap(
      this.socialService,
      SOCIAL_PATTERNS.WINK_DELETE,
      { winkId, userId },
      { operation: 'delete wink' },
    );
  }

  @Get('winks/received')
  @HttpCode(HttpStatus.OK)
  async getReceivedWinks(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<WinksListResponseDto>> {
    return await this.microserviceClient.sendAndWrap<WinksListResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.WINKS_GET_RECEIVED,
      { userId },
      { operation: 'get received winks' },
    );
  }

  @Get('winks/sent')
  @HttpCode(HttpStatus.OK)
  async getSentWinks(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<WinksListResponseDto>> {
    return await this.microserviceClient.sendAndWrap<WinksListResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.WINKS_GET_SENT,
      { userId },
      { operation: 'get sent winks' },
    );
  }

  @Patch('winks/:winkId/read')
  @HttpCode(HttpStatus.OK)
  async markWinkAsRead(
    @Param('winkId') winkId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<WinkResponseDto>> {
    return await this.microserviceClient.sendAndWrap<WinkResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.WINK_MARK_READ,
      { winkId, userId },
      { operation: 'mark wink as read' },
    );
  }

  @Get('winks/check/:targetUserId')
  @HttpCode(HttpStatus.OK)
  async checkWinkExists(
    @Param('targetUserId') targetUserId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<WinkCheckResponseDto>> {
    return await this.microserviceClient.sendAndWrap<WinkCheckResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.WINK_CHECK_EXISTS,
      { fromUserId: userId, toUserId: targetUserId },
      { operation: 'check wink exists' },
    );
  }
}
