import {
  ApproveTagDto,
  CreateCommentDto,
  CreatePostDto,
  GetCommentsDto,
  GetFeedDto,
  GetPostByIdDto,
  GetPostsByHashtagDto,
  GetUserPostsDto,
  PostListResponseDto,
  PostReactionsResponseDto,
  PostResponseDto,
  QuotePostDto,
  RejectTagDto,
  SharePostDto,
  TagApprovalResponseDto,
} from '@app/common';
import { SOCIAL_PATTERNS } from '@app/microservices';
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PostsService } from './posts.service';

@Controller()
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  // Posts
  @MessagePattern(SOCIAL_PATTERNS.POST_CREATE)
  async createPost(@Payload() dto: CreatePostDto): Promise<PostResponseDto> {
    return await this.postsService.createPost(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.POST_GET)
  async getPost(
    @Payload() dto: GetPostByIdDto & { userId?: string },
  ): Promise<PostResponseDto> {
    return await this.postsService.getPost(dto.id, dto.userId, true);
  }

  @MessagePattern(SOCIAL_PATTERNS.POSTS_BY_USER)
  async getUserPosts(
    @Payload() dto: GetUserPostsDto & { currentUserId?: string },
  ): Promise<PostListResponseDto> {
    return await this.postsService.getUserPosts(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.FEED_GET)
  async getFeed(
    @Payload() dto: GetFeedDto & { userId: string },
  ): Promise<PostListResponseDto> {
    return await this.postsService.getFeed(
      { ...dto, includeReactionBreakdown: true },
      dto.userId,
    );
  }

  @MessagePattern(SOCIAL_PATTERNS.POST_DELETE)
  async deletePost(
    @Payload() payload: { id: string; userId: string; isAdmin?: boolean },
  ): Promise<{ message: string }> {
    await this.postsService.deletePost(payload.id, payload.userId, payload.isAdmin);
    return { message: 'Post deleted successfully' };
  }

  @MessagePattern(SOCIAL_PATTERNS.POST_SHARE)
  async share(
    @Payload() payload: SharePostDto & { userId: string },
  ): Promise<PostResponseDto> {
    return await this.postsService.sharePost(payload);
  }

  @MessagePattern(SOCIAL_PATTERNS.POST_QUOTE)
  async quote(
    @Payload() payload: QuotePostDto & { userId: string },
  ): Promise<PostResponseDto> {
    return await this.postsService.quotePost(payload);
  }

  // Comments
  @MessagePattern(SOCIAL_PATTERNS.COMMENT_CREATE)
  async createComment(@Payload() dto: CreateCommentDto & { userId: string }) {
    return await this.postsService.createComment(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.COMMENTS_LIST)
  async listComments(
    @Payload() dto: GetCommentsDto & { currentUserId?: string },
  ) {
    return await this.postsService.listComments(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.COMMENT_DELETE)
  async deleteComment(@Payload() payload: { commentId: string }) {
    return await this.postsService.deleteComment(payload.commentId);
  }

  // Reactions
  @MessagePattern(SOCIAL_PATTERNS.POST_REACTION_ADD)
  async addPostReaction(
    @Payload()
    payload: {
      postId: string;
      userId: string;
      reactionType: string;
    },
  ) {
    return await this.postsService.addPostReaction(
      payload.postId,
      payload.userId,
      payload.reactionType,
    );
  }

  @MessagePattern(SOCIAL_PATTERNS.POST_REACTION_REMOVE)
  async removePostReaction(
    @Payload() payload: { postId: string; userId: string },
  ) {
    return await this.postsService.removePostReaction(
      payload.postId,
      payload.userId,
    );
  }

  @MessagePattern(SOCIAL_PATTERNS.COMMENT_REACTION_ADD)
  async addCommentReaction(
    @Payload()
    payload: {
      commentId: string;
      userId: string;
      reactionType: string;
    },
  ) {
    return await this.postsService.addCommentReaction(
      payload.commentId,
      payload.userId,
      payload.reactionType,
    );
  }

  @MessagePattern(SOCIAL_PATTERNS.COMMENT_REACTION_REMOVE)
  async removeCommentReaction(
    @Payload() payload: { commentId: string; userId: string },
  ) {
    return await this.postsService.removeCommentReaction(
      payload.commentId,
      payload.userId,
    );
  }

  @MessagePattern(SOCIAL_PATTERNS.POST_REACTIONS_GET)
  async getPostReactions(
    @Payload() payload: { postId: string },
  ): Promise<PostReactionsResponseDto> {
    return await this.postsService.getPostReactions(payload.postId);
  }

  // Hashtags
  @MessagePattern(SOCIAL_PATTERNS.HASHTAGS_TRENDING)
  async getTrendingHashtags(@Payload() dto: { limit?: number }) {
    return await this.postsService.getTrendingHashtags(dto.limit);
  }

  @MessagePattern(SOCIAL_PATTERNS.POSTS_BY_HASHTAG)
  async getPostsByHashtag(
    @Payload() dto: GetPostsByHashtagDto & { currentUserId?: string },
  ): Promise<PostListResponseDto> {
    return await this.postsService.getPostsByHashtag(
      dto.hashtag,
      dto.currentUserId,
      dto.cursor,
      dto.limit,
    );
  }

  // Tag Approval
  @MessagePattern(SOCIAL_PATTERNS.TAG_APPROVE)
  async approveTag(
    @Payload() dto: ApproveTagDto & { userId: string },
  ): Promise<TagApprovalResponseDto> {
    return await this.postsService.approveTag(dto.tagId, dto.userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.TAG_REJECT)
  async rejectTag(
    @Payload() dto: RejectTagDto & { userId: string },
  ): Promise<TagApprovalResponseDto> {
    return await this.postsService.rejectTag(dto.tagId, dto.userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.POSTS_PENDING_TAGS)
  async getPendingTaggedPosts(
    @Payload() dto: { userId: string },
  ): Promise<PostResponseDto[]> {
    return await this.postsService.getPendingTaggedPosts(dto.userId);
  }
}
