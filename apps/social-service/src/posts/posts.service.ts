import {
  GetCommentsDto,
  MicroserviceClient,
  ModerationDecisionDto,
  ModerationStatusDto,
  NotificationType,
  PostListResponseDto,
  PostReactionUserDto,
  PostReactionsResponseDto,
  PostResponseDto,
  ReactionTypeDto,
  UserResponseDto,
} from '@app/common';
import { CreateCommentDto } from '@app/common/dto/social/comment.dto';
import {
  CreatePostDto,
  GetFeedDto,
  GetUserPostsDto,
  MediaTypeDto,
  PostVisibilityDto,
  QuotePostDto,
  SharePostDto,
  ShareTypeDto,
} from '@app/common/dto/social/post.dto';
import {
  MICROSERVICE_TOKENS,
  NOTIFICATION_PATTERNS,
  SOCIAL_EVENT_PATTERNS,
  SOCKET_PATTERNS,
  USER_PATTERNS,
} from '@app/microservices';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PrismaService } from '../database/prisma.service';
import {
  Comment,
  ContentModeration,
  MediaType,
  ModerationDecision,
  ModerationStatus,
  PostVisibility,
  Prisma,
  Post as PrismaPost,
  PostMedia as PrismaPostMedia,
  PostTag as PrismaPostTag,
  ReactionType,
} from '../generated/prisma';
import { ModerationService } from '../moderation/moderation.service';
import { ModerationContext } from '../moderation/moderation.types';

// Interface for user data from user service
interface UserData {
  id: string;
  nickname: string;
  fullName?: string;
  email?: string;
  profilePictureUrl?: string;
}

@Injectable()
export class PostsService {
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly prisma: PrismaService,
    private readonly moderationService: ModerationService,
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.NOTIFICATION_SERVICE)
    private readonly notificationService: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.SOCKET_SERVICE)
    private readonly socketService: ClientProxy,
  ) {}

  /**
   * Get where condition for approved content only
   * Shows user's own content regardless of moderation status
   * Shows other users' content only if approved
   */
  private getApprovedContentWhere(currentUserId?: string) {
    const baseWhere = {
      deletedAt: null,
      moderationStatus: ModerationStatus.COMPLETED,
    };

    if (!currentUserId) {
      // No user context - only show approved content
      return {
        ...baseWhere,
        OR: [
          // Legacy content without moderation
          { moderationId: null },
          // Content with approved moderation
          {
            moderationId: { not: null },
            // We'll need to join and filter by decision
          },
        ],
      };
    }

    // With user context - show user's own content + approved content from others
    return {
      ...baseWhere,
      OR: [
        // User's own content (any moderation status)
        {
          authorId: currentUserId,
          // Remove moderation status requirement for own content
          moderationStatus: undefined,
        },
        // Other users' approved content
        {
          authorId: { not: currentUserId },
          OR: [
            // Legacy content without moderation
            { moderationId: null },
            // Content with approved moderation - we'll filter this after query
          ],
        },
      ],
    };
  }

  /**
   * Filter posts to only show approved content
   */
  private async filterApprovedPosts(
    posts: PrismaPost[],
    currentUserId?: string,
  ): Promise<PrismaPost[]> {
    if (!posts.length) return posts;

    const postsWithModeration = posts.filter((p) => p.moderationId);

    if (!postsWithModeration.length) {
      return posts;
    }

    const postIds = posts.map((p) => p.id);
    const [moderationRecords, postTags] = await Promise.all([
      this.prisma.contentModeration.findMany({
        where: {
          id: {
            in: postsWithModeration.map((p) => p.moderationId!).filter(Boolean),
          },
        },
        select: {
          id: true,
          decision: true,
          contentId: true,
        },
      }),
      this.prisma.postTag.findMany({
        where: { postId: { in: postIds } },
        select: { postId: true, status: true, taggedUserId: true },
      }),
    ]);

    const moderationMap = new Map(moderationRecords.map((m) => [m.id, m]));
    const tagsByPost = new Map<string, typeof postTags>();
    postTags.forEach((tag) => {
      if (!tagsByPost.has(tag.postId)) {
        tagsByPost.set(tag.postId, []);
      }
      tagsByPost.get(tag.postId)!.push(tag);
    });

    return posts.filter((post) => {
      if (!post.moderationId) {
        return true;
      }

      const moderation = moderationMap.get(post.moderationId);
      if (!moderation) {
        return false;
      }

      if (moderation.decision !== ModerationDecision.APPROVED) {
        return false;
      }

      const tags = tagsByPost.get(post.id) ?? [];
      if (tags.length > 0) {
        const hasRejectedTags = tags.some((tag) => tag.status === 'REJECTED');
        if (hasRejectedTags) {
          return false;
        }

        const hasPendingTags = tags.some(
          (tag) => tag.status === 'PENDING_APPROVAL',
        );
        if (hasPendingTags) {
          const isTaggedUser =
            currentUserId &&
            tags.some(
              (tag) =>
                tag.status === 'PENDING_APPROVAL' &&
                tag.taggedUserId === currentUserId,
            );
          if (!isTaggedUser) {
            return false;
          }
        }
      }

      return true;
    });
  }

  /**
   * Filter comments to only show approved content
   */
  private async filterApprovedComments(
    comments: Comment[],
  ): Promise<Comment[]> {
    if (!comments.length) return comments;

    // Get moderation records for comments that have them
    const commentsWithModeration = comments.filter((c) => c.moderationId);

    if (!commentsWithModeration.length) {
      // No comments have moderation records - return all (legacy comments)
      return comments;
    }

    // Fetch moderation decisions
    const moderationRecords = await this.prisma.contentModeration.findMany({
      where: {
        id: {
          in: commentsWithModeration
            .map((c) => c.moderationId!)
            .filter(Boolean),
        },
      },
      select: {
        id: true,
        decision: true,
        contentId: true,
      },
    });

    const moderationMap = new Map(moderationRecords.map((m) => [m.id, m]));

    // Filter comments based on moderation decision
    return comments.filter((comment) => {
      // If no moderation record, it's a legacy comment - show it
      if (!comment.moderationId) {
        return true;
      }

      // Check moderation decision
      const moderation = moderationMap.get(comment.moderationId);
      if (!moderation) {
        // Moderation record not found, hide the comment
        return false;
      }

      // Only show approved content to all users (including author)
      // Rejected/flagged content should be hidden from everyone
      return moderation.decision === ModerationDecision.APPROVED;
    });
  }

  /**
   * Check if all tags on a post are approved
   */
  private async areAllTagsApproved(postId: string): Promise<boolean> {
    const tags = await this.prisma.postTag.findMany({
      where: { postId },
      select: { status: true },
    });

    if (tags.length === 0) return true;

    return tags.every((tag) => tag.status === 'APPROVED');
  }

  /**
   * Emit a socket event for real-time updates
   */
  private async emitSocialEvent(
    eventType: string,
    eventData: Record<string, unknown>,
    targetUserIds?: string[],
    broadcastToAll = false,
  ): Promise<void> {
    console.log(
      `🚀 SOCIAL SERVICE: Attempting to emit socket event '${eventType}'`,
      {
        eventType,
        eventData,
        targetUserIds,
        broadcastToAll,
      },
    );

    try {
      const result = await this.microserviceClient.sendAndWrap(
        this.socketService,
        SOCKET_PATTERNS.SOCKET_EMIT_SOCIAL_EVENT,
        {
          eventType,
          eventData,
          targetUserIds,
          broadcastToAll,
        },
        { operation: `emit social event: ${eventType}` },
      );

      console.log(
        `✅ SOCIAL SERVICE: Successfully emitted socket event '${eventType}'`,
        result,
      );
    } catch (error) {
      console.error(
        `❌ SOCIAL SERVICE: Failed to emit social event '${eventType}':`,
        error,
      );
      // Don't throw error - socket events are non-critical
    }
  }

  private async fetchOriginalPost(
    originalPostId: string,
  ): Promise<PostResponseDto | undefined> {
    if (!originalPostId) return undefined;

    try {
      const originalPost = await this.prisma.post.findUnique({
        where: { id: originalPostId },
        include: {
          media: true,
          tags: true,
        },
      });

      if (!originalPost || originalPost.deletedAt) return undefined;

      // If this original post is itself a share/quote, we need to get the ultimate original
      if (originalPost.originalPostId && originalPost.shareType) {
        // Recursively fetch the ultimate original post
        const ultimateOriginal = await this.fetchOriginalPost(
          originalPost.originalPostId,
        );
        return ultimateOriginal;
      }

      // Fetch author information for the original post
      const author = await this.microserviceClient.sendAndWrap(
        this.userService,
        USER_PATTERNS.USER_FIND_BY_ID,
        originalPost.authorId,
        { operation: 'fetch original post author' },
      );

      return this.mapPostToDto(
        originalPost,
        author.data as UserResponseDto,
        originalPost.media,
        originalPost.tags,
      );
    } catch (error) {
      console.error('Error fetching original post:', error);
      // If original post doesn't exist or there's an error, return undefined
      return undefined;
    }
  }

  private mapPostToDto(
    post: PrismaPost,
    author: UserResponseDto,
    media: PrismaPostMedia[] = [],
    tags: PrismaPostTag[] = [],
    myReaction?: ReactionTypeDto,
    reactionBreakdown?: Record<ReactionTypeDto, number>,
    originalPost?: PostResponseDto,
    moderationDecision?: ModerationDecision,
    moderationExplanation?: string,
  ): PostResponseDto {
    return {
      id: post.id,
      authorId: post.authorId,
      author,
      content: post.content ?? undefined,
      visibility: post.visibility as unknown as PostVisibilityDto,
      allowComments: post.allowComments,
      isEdited: post.isEdited,
      deletedAt: post.deletedAt ?? undefined,
      originalPostId: post.originalPostId ?? undefined,
      originalPost,
      shareType: post.shareType as unknown as ShareTypeDto | undefined,
      commentsCount: post.commentsCount,
      reactionsCount: post.reactionsCount,
      resharesCount: post.resharesCount,
      quotesCount: post.quotesCount,
      media: media.map((m) => ({
        id: m.id,
        fileKey: m.fileKey,
        url: m.url,
        type: m.type as unknown as MediaTypeDto,
        order: m.order,
      })),
      tags: tags.map((t) => ({
        id: t.id,
        userId: t.taggedUserId,
        status: t.status as unknown as import('@app/common').TagStatusDto,
        respondedAt: t.respondedAt ?? undefined,
      })),
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      moderationStatus: post.moderationStatus as unknown as
        | ModerationStatusDto
        | undefined,
      moderationDecision: moderationDecision as unknown as
        | ModerationDecisionDto
        | undefined,
      moderationExplanation,
      myReaction,
      reactionBreakdown,
    };
  }

  private async ensureDailyQuota(authorId: string): Promise<void> {
    const settings = await this.prisma.userSocialSettings.findUnique({
      where: { userId: authorId },
    });
    const maxPerDay = settings?.maxPostsPerDay ?? 1;
    if (maxPerDay <= 0) return;
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const countToday = await this.prisma.post.count({
      where: { authorId, createdAt: { gte: startOfDay }, deletedAt: null },
    });
    if (countToday >= maxPerDay) {
      throw new ForbiddenException(
        `Daily posting limit reached (${maxPerDay}/day)`,
      );
    }
  }

  private async createHashtags(postId: string, hashtags?: string[]) {
    if (!hashtags?.length) return;
    const tags = Array.from(
      new Set(hashtags.map((t) => t.trim().toLowerCase()).filter(Boolean)),
    );
    const hashtagRecords = await Promise.all(
      tags.map((tag) =>
        this.prisma.hashtag.upsert({
          where: { tag },
          update: {},
          create: { tag },
        }),
      ),
    );
    await this.prisma.postHashtag.createMany({
      data: hashtagRecords.map((h) => ({ postId, hashtagId: h.id })),
      skipDuplicates: true,
    });
  }

  private async createPostTags(postId: string, taggedUserIds?: string[]) {
    if (!taggedUserIds?.length) return;
    const unique = Array.from(new Set(taggedUserIds));
    await this.prisma.postTag.createMany({
      data: unique.map((uid) => ({ postId, taggedUserId: uid })),
      skipDuplicates: true,
    });
  }

  private async createPostMentions(
    postId: string,
    mentionedUserIds?: string[],
  ) {
    if (!mentionedUserIds?.length) return;
    const unique = Array.from(new Set(mentionedUserIds));
    await this.prisma.postMention.createMany({
      data: unique.map((uid) => ({ postId, mentionedUserId: uid })),
      skipDuplicates: true,
    });
  }

  private async notifyUsers(
    type: NotificationType,
    recipients: string[],
    payload: {
      title: string;
      message: string;
      data?: Record<string, unknown>;
      sourceUserId?: string;
      sourceType?: string;
      sourceId?: string;
    },
  ) {
    if (!recipients.length) return;
    await Promise.all(
      recipients.map((userId) =>
        this.microserviceClient
          .sendAndUnwrap(
            this.notificationService,
            NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
            {
              userId,
              type,
              title: payload.title,
              message: payload.message,
              data: payload.data,
              sourceUserId: payload.sourceUserId,
              sourceType: payload.sourceType,
              sourceId: payload.sourceId,
            },
            { operation: 'create social notification' },
          )
          .catch(() => undefined),
      ),
    );
  }

  async createPost(_dto: CreatePostDto): Promise<PostResponseDto> {
    const dto = _dto;
    console.log(
      '🎬 Social Service received createPost DTO:',
      JSON.stringify(dto, null, 2),
    );
    if (!dto.authorId) throw new ForbiddenException('Missing authorId');
    await this.ensureDailyQuota(dto.authorId);

    if (dto.media?.some((m) => !Object.values(MediaTypeDto).includes(m.type))) {
      throw new ForbiddenException('Invalid media type');
    }

    const post = await this.prisma.post.create({
      data: {
        authorId: dto.authorId,
        content: dto.content ?? null,
        visibility: dto.visibility as unknown as PostVisibility,
        allowComments: dto.allowComments ?? true,
        moderationStatus: ModerationStatus.PENDING,
      },
    });

    if (dto.media?.length) {
      console.log('🎬 Creating media for post:', dto.media);
      const mediaData = dto.media.map(
        (m, idx): Prisma.PostMediaCreateManyInput => ({
          postId: post.id,
          fileKey: m.fileKey,
          url: m.url,
          type: m.type as unknown as MediaType,
          order: m.order ?? idx,
        }),
      );
      console.log('🎬 Media data to insert:', mediaData);
      await this.prisma.postMedia.createMany({
        data: mediaData,
      });
      console.log('✅ Media creation completed');
    } else {
      console.log('❌ No media to create, dto.media:', dto.media);
    }

    await Promise.all([
      this.createHashtags(post.id, dto.hashtags),
      this.createPostTags(post.id, dto.taggedUserIds),
      this.createPostMentions(post.id, dto.mentionedUserIds),
    ]);

    const media = await this.prisma.postMedia.findMany({
      where: { postId: post.id },
      orderBy: { order: 'asc' },
    });
    const tags = await this.prisma.postTag.findMany({
      where: { postId: post.id },
    });

    // Moderate content synchronously - wait for results
    if (dto.content) {
      try {
        const moderationResult = await this.moderatePostSync(
          post.id,
          dto.content,
          dto.authorId,
        );

        // Link moderation record — post stays PENDING until admin approves
        await this.prisma.post.update({
          where: { id: post.id },
          data: {
            moderationId: moderationResult.id,
          },
        });
      } catch (error) {
        // If moderation fails, mark post as failed
        await this.prisma.post.update({
          where: { id: post.id },
          data: { moderationStatus: ModerationStatus.FAILED },
        });

        // Re-throw error to be handled by the controller
        throw error;
      }
    } else {
      // Media-only post: create a pending moderation record for admin review
      const mediaModeration = await this.prisma.contentModeration.create({
        data: {
          contentId: post.id,
          contentType: 'post',
          authorId: dto.authorId,
          content: '[media-only post]',
          status: ModerationStatus.PENDING,
          decision: ModerationDecision.PENDING,
          aiProvider: 'manual',
          aiModel: 'manual',
          explanation: 'Media-only post awaiting manual review',
          reviewRequired: true,
        },
      });
      await this.prisma.post.update({
        where: { id: post.id },
        data: { moderationId: mediaModeration.id },
      });
    }

    // Fetch author information for the created post
    const author = await this.microserviceClient.sendAndWrap(
      this.userService,
      USER_PATTERNS.USER_FIND_BY_ID,
      post.authorId,
      { operation: 'fetch post author' },
    );

    return this.mapPostToDto(post, author.data as UserResponseDto, media, tags);
  }

  async getPost(
    id: string,
    currentUserId?: string,
    includeReactionBreakdown = false,
  ): Promise<PostResponseDto> {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: {
        media: true,
        tags: true,
      },
    });
    if (!post) throw new NotFoundException('Post not found');

    // Check if user has permission to view this post based on visibility
    if (post.visibility === 'PRIVATE' && post.authorId !== currentUserId) {
      throw new ForbiddenException('Post not found'); // Don't reveal it exists
    }

    if (
      post.visibility === 'FRIENDS' &&
      currentUserId &&
      post.authorId !== currentUserId
    ) {
      // Check if viewer is friends with the author
      const friendship = await this.prisma.userRelationship.findFirst({
        where: {
          OR: [
            {
              fromUserId: currentUserId,
              toUserId: post.authorId,
              type: 'FRIEND',
              status: 'ACCEPTED',
            },
            {
              fromUserId: post.authorId,
              toUserId: currentUserId,
              type: 'FRIEND',
              status: 'ACCEPTED',
            },
          ],
        },
      });
      if (!friendship) {
        throw new ForbiddenException('Post not found');
      }
    }

    if (
      post.visibility === 'FOLLOWERS' &&
      currentUserId &&
      post.authorId !== currentUserId
    ) {
      // Check if viewer follows the author or is friends
      const relationship = await this.prisma.userRelationship.findFirst({
        where: {
          OR: [
            {
              fromUserId: currentUserId,
              toUserId: post.authorId,
              status: 'ACCEPTED',
            },
            {
              fromUserId: post.authorId,
              toUserId: currentUserId,
              type: 'FRIEND',
              status: 'ACCEPTED',
            },
          ],
        },
      });
      if (!relationship) {
        throw new ForbiddenException('Post not found');
      }
    }

    const promises: Promise<unknown>[] = [
      this.prisma.postMedia.findMany({
        where: { postId: id },
        orderBy: { order: 'asc' },
      }),
      this.prisma.postTag.findMany({ where: { postId: id } }),
    ];

    // Fetch user's reaction if currentUserId is provided
    if (currentUserId) {
      promises.push(
        this.prisma.postReaction.findUnique({
          where: {
            userId_postId: { userId: currentUserId, postId: id },
          },
          select: { reactionType: true },
        }),
      );
    }

    // Add reaction breakdown if requested
    if (includeReactionBreakdown) {
      promises.push(this.getReactionBreakdown(id));
    }

    const results = await Promise.all(promises);
    const media = results[0] as PrismaPostMedia[];
    const tags = results[1] as PrismaPostTag[];
    const userReaction = results[2] as { reactionType: ReactionType } | null;
    const reactionBreakdown = includeReactionBreakdown
      ? (results[3] as Record<ReactionTypeDto, number>)
      : undefined;

    // Fetch original post if this is a shared/quoted post
    const originalPost = post.originalPostId
      ? await this.fetchOriginalPost(post.originalPostId)
      : undefined;

    // Fetch author information for the post
    const author = await this.microserviceClient.sendAndWrap(
      this.userService,
      USER_PATTERNS.USER_FIND_BY_ID,
      post.authorId,
      { operation: 'fetch post author' },
    );

    return this.mapPostToDto(
      post,
      author.data as UserResponseDto,
      media,
      tags,
      userReaction?.reactionType as ReactionTypeDto | undefined,
      reactionBreakdown,
      originalPost,
    );
  }

  async getUserPosts(
    dto: GetUserPostsDto & {
      currentUserId?: string;
      includeReactionBreakdown?: boolean;
    },
  ): Promise<PostListResponseDto> {
    const limit = Math.min(Math.max(dto.limit ?? 20, 1), 50);
    let cursorCreatedAt: Date | null = null;
    if (dto.cursor) {
      const cursorPost: PrismaPost | null = await this.prisma.post.findUnique({
        where: { id: dto.cursor },
      });
      cursorCreatedAt = cursorPost?.createdAt ?? null;
    }
    const where: {
      authorId: string;
      deletedAt: null;
      createdAt?: { lt: Date };
      visibility?:
        | PostVisibility
        | { not: PostVisibility }
        | { in: PostVisibility[] };
    } = {
      authorId: dto.userId,
      deletedAt: null,
    };
    if (cursorCreatedAt) where.createdAt = { lt: cursorCreatedAt };

    // Apply visibility filtering based on relationship between viewer and profile owner
    if (dto.currentUserId !== dto.userId) {
      // Not viewing own profile - need to check relationships and filter visibility
      if (dto.currentUserId) {
        // Check if viewer is friend or follower of profile owner
        const relationship = await this.prisma.userRelationship.findFirst({
          where: {
            OR: [
              {
                fromUserId: dto.currentUserId,
                toUserId: dto.userId,
                status: 'ACCEPTED',
              },
              {
                fromUserId: dto.userId,
                toUserId: dto.currentUserId,
                status: 'ACCEPTED',
              },
            ],
          },
          select: { type: true },
        });

        const isFriend = relationship?.type === 'FRIEND';
        const isFollower = relationship?.type === 'FOLLOW' || isFriend;

        // Filter posts based on visibility and relationship
        if (isFriend) {
          // Friends can see PUBLIC, FOLLOWERS, and FRIENDS posts
          where.visibility = { in: ['PUBLIC', 'FOLLOWERS', 'FRIENDS'] };
        } else if (isFollower) {
          // Followers can see PUBLIC and FOLLOWERS posts
          where.visibility = { in: ['PUBLIC', 'FOLLOWERS'] };
        } else {
          // Strangers can only see PUBLIC posts
          where.visibility = 'PUBLIC';
        }
      } else {
        // Not logged in - only show PUBLIC posts
        where.visibility = 'PUBLIC';
      }
    }
    // If viewing own profile (dto.currentUserId === dto.userId), show all posts including PRIVATE
    const posts = await this.prisma.post.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
    });

    // Filter posts based on moderation status
    const filteredPosts = await this.filterApprovedPosts(
      posts,
      dto.currentUserId,
    );
    const hasMore = filteredPosts.length > limit;
    const slice = hasMore ? filteredPosts.slice(0, limit) : filteredPosts;
    const nextCursor = hasMore ? slice[slice.length - 1].id : undefined;

    const postIds = slice.map((p) => p.id);
    const promises: Promise<unknown>[] = [
      this.prisma.postMedia.findMany({
        where: { postId: { in: postIds } },
        orderBy: { order: 'asc' },
      }),
      this.prisma.postTag.findMany({ where: { postId: { in: postIds } } }),
      // Fetch moderation data for these posts
      this.prisma.contentModeration.findMany({
        where: { contentId: { in: postIds }, contentType: 'post' },
        select: { contentId: true, decision: true, explanation: true },
      }),
    ];

    // Only fetch reactions if currentUserId is provided
    if (dto.currentUserId) {
      promises.push(
        this.prisma.postReaction.findMany({
          where: {
            postId: { in: postIds },
            userId: dto.currentUserId,
          },
          select: { postId: true, reactionType: true },
        }),
      );
    }

    const results = await Promise.all(promises);
    const media = results[0] as PrismaPostMedia[];
    const tags = results[1] as PrismaPostTag[];
    const moderations = results[2] as {
      contentId: string;
      decision: ModerationDecision;
      explanation: string | null;
    }[];

    // userReactions is at index 3 only if currentUserId was provided
    const userReactions =
      (results[3] as
        | {
            postId: string;
            reactionType: ReactionType;
          }[]
        | undefined) ?? [];

    const mediaMap = new Map<string, PrismaPostMedia[]>(
      postIds.map((id) => [id, [] as PrismaPostMedia[]]),
    );
    media.forEach((m) => mediaMap.get(m.postId)?.push(m));

    const tagMap = new Map<string, PrismaPostTag[]>(
      postIds.map((id) => [id, [] as PrismaPostTag[]]),
    );
    tags.forEach((t) => tagMap.get(t.postId)?.push(t));

    // Map moderation data by contentId
    const moderationMap = new Map<
      string,
      { decision: ModerationDecision; explanation: string | null }
    >();
    moderations.forEach((m) => {
      moderationMap.set(m.contentId, {
        decision: m.decision,
        explanation: m.explanation,
      });
    });

    // Map user reactions by postId
    const reactionMap = new Map<string, ReactionTypeDto>();
    if (userReactions.length > 0) {
      userReactions.forEach((r) => {
        reactionMap.set(r.postId, r.reactionType as ReactionTypeDto);
      });
    }

    // Fetch original posts for shared/quoted posts (handling nested shares)
    const originalPostsMap = new Map<string, PostResponseDto>();
    const originalPostIds = slice
      .filter((p) => p.originalPostId)
      .map((p) => p.originalPostId!);

    if (originalPostIds.length > 0) {
      // For bulk operations, use the individual recursive method for each post
      const originalPostPromises = originalPostIds.map(async (originalId) => {
        const originalPost = await this.fetchOriginalPost(originalId);
        return { originalId, originalPost };
      });

      const originalPostResults = await Promise.all(originalPostPromises);
      originalPostResults.forEach(({ originalId, originalPost }) => {
        if (originalPost) {
          originalPostsMap.set(originalId, originalPost);
        }
      });
    }

    // Bulk fetch author information for all posts
    const authorIds = [...new Set(slice.map((p) => p.authorId))];
    const authorsResponse = await this.microserviceClient.sendAndWrap(
      this.userService,
      USER_PATTERNS.USER_BULK_FIND_BY_IDS,
      authorIds,
      { operation: 'bulk fetch post authors' },
    );

    // Create author map for quick lookup
    const authorMap = new Map<string, UserResponseDto>();
    if (authorsResponse.data && Array.isArray(authorsResponse.data)) {
      authorsResponse.data.forEach((author: UserResponseDto) => {
        authorMap.set(author.id, author);
      });
    }

    return {
      posts: slice
        .map((p) => {
          const author = authorMap.get(p.authorId);
          if (!author) {
            console.warn(
              `Author not found for post ${p.id}, authorId: ${p.authorId}`,
            );
            // Return a placeholder author or skip this post
            return null;
          }
          const moderation = moderationMap.get(p.id);
          return this.mapPostToDto(
            p,
            author,
            mediaMap.get(p.id) ?? [],
            tagMap.get(p.id) ?? [],
            reactionMap.get(p.id), // Pass user's reaction for this post
            undefined, // reactionBreakdown
            p.originalPostId
              ? originalPostsMap.get(p.originalPostId)
              : undefined,
            moderation?.decision,
            moderation?.explanation ?? undefined,
          );
        })
        .filter(Boolean) as PostResponseDto[], // Filter out null entries
      hasMore,
      nextCursor,
    };
  }

  async getFeed(
    dto: GetFeedDto & { includeReactionBreakdown?: boolean },
    userId: string,
  ): Promise<PostListResponseDto> {
    const limit = Math.min(Math.max(dto.limit ?? 20, 1), 50);
    let cursorCreatedAt: Date | null = null;
    if (dto.cursor) {
      const cursorPost: PrismaPost | null = await this.prisma.post.findUnique({
        where: { id: dto.cursor },
      });
      cursorCreatedAt = cursorPost?.createdAt ?? null;
    }

    // Determine feed type - default to FOR_YOU if not specified
    const feedType = dto.feedType as
      | 'FOR_YOU'
      | 'FOLLOWING'
      | 'LOCAL'
      | undefined;

    const where: {
      deletedAt: null;
      createdAt?: { lt: Date };
      authorId?: { in: string[] };
      visibility?: PostVisibility;
      moderationStatus?: ModerationStatus;
      OR?: Array<{
        authorId?: string | { in: string[] };
        visibility?: PostVisibility | { in: PostVisibility[] };
      }>;
    } = {
      deletedAt: null,
    };

    if (cursorCreatedAt) where.createdAt = { lt: cursorCreatedAt };

    if (feedType === 'FOLLOWING') {
      // Following feed: Show posts from people user follows or is friends with, respecting visibility
      console.log(`📋 Getting FOLLOWING feed for user: ${userId}`);

      const relationships = await this.prisma.userRelationship.findMany({
        where: {
          OR: [
            { fromUserId: userId, type: 'FOLLOW', status: 'ACCEPTED' },
            { fromUserId: userId, type: 'FRIEND', status: 'ACCEPTED' },
            { toUserId: userId, type: 'FRIEND', status: 'ACCEPTED' },
          ],
        },
        select: { fromUserId: true, toUserId: true, type: true },
      });

      const followedIds = new Set<string>();
      const friendIds = new Set<string>();

      relationships.forEach((r) => {
        if (r.type === 'FOLLOW') {
          followedIds.add(r.toUserId);
        }
        if (r.type === 'FRIEND') {
          const friendId = r.fromUserId === userId ? r.toUserId : r.fromUserId;
          friendIds.add(friendId);
          followedIds.add(friendId); // Friends are also followed
        }
      });

      // Complex visibility filtering for FOLLOWING feed
      where.OR = [
        // User's own posts (all visibility levels except we'll filter PRIVATE later)
        {
          authorId: userId,
          visibility: { in: ['PUBLIC', 'FOLLOWERS', 'FRIENDS'] },
        },
        // PUBLIC posts from anyone we follow
        {
          authorId: { in: Array.from(followedIds) },
          visibility: 'PUBLIC',
        },
        // FOLLOWERS posts from anyone we follow
        {
          authorId: { in: Array.from(followedIds) },
          visibility: 'FOLLOWERS',
        },
        // FRIENDS posts only from actual friends
        {
          authorId: { in: Array.from(friendIds) },
          visibility: 'FRIENDS',
        },
      ];

      console.log(
        `👥 Following ${followedIds.size} users, friends with ${friendIds.size} users`,
      );
    } else {
      // For You feed: Show public posts from everyone, potentially with algorithmic ranking
      console.log(`🌍 Getting FOR_YOU feed for user: ${userId}`);

      where.visibility = 'PUBLIC'; // Only show public posts for discovery

      // Optional: You could add more sophisticated filtering here like:
      // - Posts from users in the same location
      // - Posts with similar interests/hashtags
      // - Popular posts (high engagement)
      // For now, we'll show all public posts
    }
    const posts = await this.prisma.post.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
    });

    const combinedPosts = posts;

    // Filter posts based on moderation status
    const filteredPosts = await this.filterApprovedPosts(combinedPosts, userId);
    const hasMore = filteredPosts.length > limit;
    const slice = hasMore ? filteredPosts.slice(0, limit) : filteredPosts;
    const nextCursor = hasMore ? slice[slice.length - 1].id : undefined;

    const postIds = slice.map((p) => p.id);
    const [media, tags, userReactions, moderations] = (await Promise.all([
      this.prisma.postMedia.findMany({
        where: { postId: { in: postIds } },
        orderBy: { order: 'asc' },
      }),
      this.prisma.postTag.findMany({ where: { postId: { in: postIds } } }),
      // Fetch user's reactions for these posts
      this.prisma.postReaction.findMany({
        where: {
          postId: { in: postIds },
          userId,
        },
        select: { postId: true, reactionType: true },
      }),
      // Fetch moderation data for these posts
      this.prisma.contentModeration.findMany({
        where: { contentId: { in: postIds }, contentType: 'post' },
        select: { contentId: true, decision: true, explanation: true },
      }),
    ])) as [
      PrismaPostMedia[],
      PrismaPostTag[],
      { postId: string; reactionType: ReactionType }[],
      {
        contentId: string;
        decision: ModerationDecision;
        explanation: string | null;
      }[],
    ];

    const mediaMap = new Map<string, PrismaPostMedia[]>(
      postIds.map((id) => [id, [] as PrismaPostMedia[]]),
    );
    media.forEach((m) => mediaMap.get(m.postId)?.push(m));

    const tagMap = new Map<string, PrismaPostTag[]>(
      postIds.map((id) => [id, [] as PrismaPostTag[]]),
    );
    tags.forEach((t) => tagMap.get(t.postId)?.push(t));

    // Map moderation data by contentId
    const moderationMap = new Map<
      string,
      { decision: ModerationDecision; explanation: string | null }
    >();
    moderations.forEach((m) => {
      moderationMap.set(m.contentId, {
        decision: m.decision,
        explanation: m.explanation,
      });
    });

    // Map user reactions by postId
    const reactionMap = new Map<string, ReactionTypeDto>();
    userReactions.forEach((r) => {
      reactionMap.set(r.postId, r.reactionType as ReactionTypeDto);
    });

    // Get reaction breakdowns if requested
    const reactionBreakdowns: Map<
      string,
      Record<ReactionTypeDto, number>
    > = new Map();
    if (dto.includeReactionBreakdown) {
      const breakdownPromises = postIds.map(async (postId) => {
        const breakdown = await this.getReactionBreakdown(postId);
        return { postId, breakdown };
      });
      const breakdownResults = await Promise.all(breakdownPromises);
      breakdownResults.forEach(({ postId, breakdown }) => {
        reactionBreakdowns.set(postId, breakdown);
      });
    }

    // Fetch original posts for shared/quoted posts (handling nested shares)
    const originalPostsMap = new Map<string, PostResponseDto>();
    const originalPostIds = slice
      .filter((p) => p.originalPostId)
      .map((p) => p.originalPostId!);

    if (originalPostIds.length > 0) {
      // For bulk operations, use the individual recursive method for each post
      const originalPostPromises = originalPostIds.map(async (originalId) => {
        const originalPost = await this.fetchOriginalPost(originalId);
        return { originalId, originalPost };
      });

      const originalPostResults = await Promise.all(originalPostPromises);
      originalPostResults.forEach(({ originalId, originalPost }) => {
        if (originalPost) {
          originalPostsMap.set(originalId, originalPost);
        }
      });
    }

    // Bulk fetch author information for all posts
    const authorIds = [...new Set(slice.map((p) => p.authorId))];
    const authorsResponse = await this.microserviceClient.sendAndWrap(
      this.userService,
      USER_PATTERNS.USER_BULK_FIND_BY_IDS,
      authorIds,
      { operation: 'bulk fetch feed post authors' },
    );

    // Create author map for quick lookup
    const authorMap = new Map<string, UserResponseDto>();
    if (authorsResponse.data && Array.isArray(authorsResponse.data)) {
      authorsResponse.data.forEach((author: UserResponseDto) => {
        authorMap.set(author.id, author);
      });
    }

    return {
      posts: slice
        .map((p) => {
          const author = authorMap.get(p.authorId);
          if (!author) {
            console.warn(
              `Author not found for post ${p.id}, authorId: ${p.authorId}`,
            );
            // Return a placeholder author or skip this post
            return null;
          }
          const moderation = moderationMap.get(p.id);
          return this.mapPostToDto(
            p,
            author,
            mediaMap.get(p.id) ?? [],
            tagMap.get(p.id) ?? [],
            reactionMap.get(p.id), // Pass user's reaction for this post
            reactionBreakdowns.get(p.id), // Pass reaction breakdown if available
            p.originalPostId
              ? originalPostsMap.get(p.originalPostId)
              : undefined,
            moderation?.decision,
            moderation?.explanation ?? undefined,
          );
        })
        .filter(Boolean) as PostResponseDto[], // Filter out null entries
      hasMore,
      nextCursor,
    };
  }

  async deletePost(id: string, userId: string, isAdmin = false) {
    const post = await this.prisma.post.findUnique({ where: { id } });
    if (!post) throw new NotFoundException('Post not found');
    if (!isAdmin && post.authorId !== userId)
      throw new ForbiddenException('Not allowed');
    await this.prisma.post.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async sharePost(
    payload: SharePostDto & { userId: string },
  ): Promise<PostResponseDto> {
    const original = await this.prisma.post.findUnique({
      where: { id: payload.originalPostId },
    });
    if (!original) throw new NotFoundException('Original post not found');

    const post = await this.prisma.post.create({
      data: {
        authorId: payload.userId,
        visibility: 'PUBLIC',
        allowComments: true,
        originalPostId: original.id,
        shareType: 'RESHARE',
      },
    });

    await this.prisma.post.update({
      where: { id: original.id },
      data: { resharesCount: { increment: 1 } },
    });

    if (original.authorId !== payload.userId) {
      await this.notifyUsers(
        NotificationType.POST_SHARED,
        [original.authorId],
        {
          title: 'Your post was shared',
          message: 'Someone reshared your post',
          data: { postId: original.id, shareId: post.id },
          sourceUserId: payload.userId,
          sourceType: 'post_share',
          sourceId: post.id,
        },
      );
    }

    // Fetch author information for the shared post
    const author = await this.microserviceClient.sendAndWrap(
      this.userService,
      USER_PATTERNS.USER_FIND_BY_ID,
      post.authorId,
      { operation: 'fetch share post author' },
    );

    return this.mapPostToDto(post, author.data as UserResponseDto, []);
  }

  async quotePost(
    payload: QuotePostDto & { userId: string },
  ): Promise<PostResponseDto> {
    const original = await this.prisma.post.findUnique({
      where: { id: payload.originalPostId },
    });
    if (!original) throw new NotFoundException('Original post not found');

    const post = await this.prisma.post.create({
      data: {
        authorId: payload.userId,
        content: payload.content,
        visibility: 'PUBLIC',
        allowComments: true,
        originalPostId: original.id,
        shareType: 'QUOTE',
      },
    });

    await this.prisma.post.update({
      where: { id: original.id },
      data: { quotesCount: { increment: 1 } },
    });

    if (original.authorId !== payload.userId) {
      await this.notifyUsers(
        NotificationType.POST_QUOTED,
        [original.authorId],
        {
          title: 'Your post was quoted',
          message: 'Someone quoted your post',
          data: { postId: original.id, quoteId: post.id },
          sourceUserId: payload.userId,
          sourceType: 'post_quote',
          sourceId: post.id,
        },
      );
    }

    // Fetch author information for the quoted post
    const author = await this.microserviceClient.sendAndWrap(
      this.userService,
      USER_PATTERNS.USER_FIND_BY_ID,
      post.authorId,
      { operation: 'fetch quote post author' },
    );

    return this.mapPostToDto(post, author.data as UserResponseDto, []);
  }

  async createComment(dto: CreateCommentDto & { userId: string }) {
    const post = await this.prisma.post.findUnique({
      where: { id: dto.postId },
    });
    if (!post) throw new NotFoundException('Post not found');
    if (post.deletedAt) throw new ForbiddenException('Post deleted');

    let depth = 0;
    if (dto.parentCommentId) {
      const parent = await this.prisma.comment.findUnique({
        where: { id: dto.parentCommentId },
      });
      if (!parent) throw new NotFoundException('Parent comment not found');
      if (parent.depth !== 0)
        throw new ForbiddenException('Replies allowed only one level deep');
      depth = 1;
    }

    const comment = await this.prisma.comment.create({
      data: {
        postId: dto.postId,
        authorId: dto.userId,
        content: dto.content,
        parentCommentId: dto.parentCommentId ?? null,
        depth,
        moderationStatus: ModerationStatus.PENDING,
      },
    });

    // Don't increment comment count immediately - wait for moderation to complete
    // The count will be updated after moderation is successful
    // Don't increment reply count immediately - wait for moderation to complete
    // The count will be updated after moderation is successful

    if (dto.mentionedUserIds?.length) {
      const unique = Array.from(new Set(dto.mentionedUserIds));
      await this.prisma.commentMention.createMany({
        data: unique.map((uid) => ({
          commentId: comment.id,
          mentionedUserId: uid,
        })),
        skipDuplicates: true,
      });
      await this.notifyUsers(NotificationType.USER_MENTIONED, unique, {
        title: 'You were mentioned in a comment',
        message: 'A user mentioned you in a comment',
        data: { postId: dto.postId, commentId: comment.id },
        sourceUserId: dto.userId,
        sourceType: 'comment',
        sourceId: comment.id,
      });
    }

    if (post.authorId !== dto.userId) {
      await this.notifyUsers(NotificationType.POST_COMMENTED, [post.authorId], {
        title: 'New comment on your post',
        message: 'Someone commented on your post',
        data: { postId: dto.postId, commentId: comment.id },
        sourceUserId: dto.userId,
        sourceType: 'comment',
        sourceId: comment.id,
      });
    }

    // Moderate content synchronously - wait for results
    try {
      const moderationResult = await this.moderateCommentSync(
        comment.id,
        dto.content,
        dto.userId,
        post.content ?? undefined,
      );

      // Update comment with moderation results
      await this.prisma.comment.update({
        where: { id: comment.id },
        data: {
          moderationStatus: ModerationStatus.COMPLETED,
          moderationId: moderationResult.id,
        },
      });

      // Only increment comment count if the comment was approved
      if (moderationResult.decision === ModerationDecision.APPROVED) {
        await this.prisma.post.update({
          where: { id: dto.postId },
          data: { commentsCount: { increment: 1 } },
        });

        // Also increment reply count for parent comment if this is a reply
        if (dto.parentCommentId) {
          await this.prisma.comment.update({
            where: { id: dto.parentCommentId },
            data: { repliesCount: { increment: 1 } },
          });
        }
      }
    } catch (error) {
      // If moderation fails, mark comment as failed
      await this.prisma.comment.update({
        where: { id: comment.id },
        data: { moderationStatus: ModerationStatus.FAILED },
      });

      // Re-throw error to be handled by the controller
      throw error;
    }

    return comment;
  }

  async listComments(dto: GetCommentsDto & { currentUserId?: string }) {
    const limit = Math.min(Math.max(dto.limit ?? 20, 1), 50);
    let cursorCreatedAt: Date | null = null;
    if (dto.cursor) {
      const cursorComment: Comment | null =
        await this.prisma.comment.findUnique({
          where: { id: dto.cursor },
        });
      cursorCreatedAt = cursorComment?.createdAt ?? null;
    }
    const whereComments: Prisma.CommentWhereInput = {
      postId: dto.postId,
      deletedAt: null, // Don't show deleted comments
      ...(dto.parentCommentId
        ? { parentCommentId: dto.parentCommentId }
        : { depth: 0 }),
      ...(cursorCreatedAt ? { createdAt: { lt: cursorCreatedAt } } : {}),
    };
    const comments = await this.prisma.comment.findMany({
      where: whereComments,
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
    });

    // Filter comments based on moderation status
    const filteredComments = await this.filterApprovedComments(comments);
    const hasMore = filteredComments.length > limit;
    const slice = hasMore ? filteredComments.slice(0, limit) : filteredComments;
    const nextCursor = hasMore ? slice[slice.length - 1].id : undefined;

    // If currentUserId is provided, fetch user reactions for these comments
    let userReactions: { commentId: string; reactionType: ReactionType }[] = [];
    if (dto.currentUserId && slice.length > 0) {
      const commentIds = slice.map((c) => c.id);
      userReactions = await this.prisma.commentReaction.findMany({
        where: {
          commentId: { in: commentIds },
          userId: dto.currentUserId,
        },
        select: { commentId: true, reactionType: true },
      });
    }

    // Map user reactions to comments
    const reactionMap = new Map<string, ReactionTypeDto>();
    userReactions.forEach((r) => {
      reactionMap.set(r.commentId, r.reactionType as ReactionTypeDto);
    });

    // Map comments to response DTOs with user reactions
    const commentsWithReactions = slice.map((comment) => ({
      ...comment,
      myReaction: reactionMap.get(comment.id),
    }));

    return { comments: commentsWithReactions, hasMore, nextCursor };
  }

  async deleteComment(commentId: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
    });
    if (!comment) throw new NotFoundException('Comment not found');
    await this.prisma.comment.update({
      where: { id: commentId },
      data: { deletedAt: new Date() },
    });
  }

  async addPostReaction(postId: string, userId: string, reactionType: string) {
    console.log(`🎯 SOCIAL SERVICE: addPostReaction called`, {
      postId,
      userId,
      reactionType,
    });

    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');
    const existing = await this.prisma.postReaction.findUnique({
      where: { userId_postId: { userId, postId } },
    });

    if (existing) {
      if (existing.reactionType !== reactionType) {
        await this.prisma.postReaction.update({
          where: { id: existing.id },
          data: { reactionType: reactionType as ReactionType },
        });

        // Emit socket event for reaction update
        await this.emitSocialEvent(
          SOCIAL_EVENT_PATTERNS.POST_REACTION_UPDATED,
          {
            postId,
            userId,
            reactionType,
            previousReactionType: existing.reactionType,
            authorId: post.authorId,
          },
          undefined, // Send to all users viewing this post
          true, // Broadcast to all for real-time updates
        );
      }
      return { updated: true };
    }

    await this.prisma.$transaction([
      this.prisma.postReaction.create({
        data: {
          postId,
          userId,
          reactionType: reactionType as ReactionType,
        },
      }),
      this.prisma.post.update({
        where: { id: postId },
        data: { reactionsCount: { increment: 1 } },
      }),
    ]);

    // Send notification to post author (existing logic)
    if (post.authorId !== userId) {
      await this.notifyUsers(NotificationType.POST_LIKED, [post.authorId], {
        title: 'Your post received a reaction',
        message: 'Someone reacted to your post',
        data: { postId },
        sourceUserId: userId,
        sourceType: 'post_reaction',
        sourceId: postId,
      });
    }

    // Emit socket event for new reaction
    await this.emitSocialEvent(
      SOCIAL_EVENT_PATTERNS.POST_REACTION_ADDED,
      {
        postId,
        userId,
        reactionType,
        authorId: post.authorId,
      },
      undefined, // Send to all users viewing this post
      true, // Broadcast to all for real-time updates
    );

    return { created: true };
  }

  async removePostReaction(postId: string, userId: string) {
    console.log(`🎯 SOCIAL SERVICE: removePostReaction called`, {
      postId,
      userId,
    });

    const existing = await this.prisma.postReaction.findUnique({
      where: { userId_postId: { userId, postId } },
    });
    if (!existing) return { removed: false };

    // Get post info for socket event
    const post = await this.prisma.post.findUnique({ where: { id: postId } });

    await this.prisma.$transaction([
      this.prisma.postReaction.delete({ where: { id: existing.id } }),
      this.prisma.post.update({
        where: { id: postId },
        data: { reactionsCount: { decrement: 1 } },
      }),
    ]);

    // Emit socket event for removed reaction
    await this.emitSocialEvent(
      SOCIAL_EVENT_PATTERNS.POST_REACTION_REMOVED,
      {
        postId,
        userId,
        reactionType: existing.reactionType,
        authorId: post?.authorId,
      },
      undefined, // Send to all users viewing this post
      true, // Broadcast to all for real-time updates
    );

    return { removed: true };
  }

  async addCommentReaction(
    commentId: string,
    userId: string,
    reactionType: string,
  ) {
    console.log(`🎯 SOCIAL SERVICE: addCommentReaction called`, {
      commentId,
      userId,
      reactionType,
    });

    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
    });
    if (!comment) throw new NotFoundException('Comment not found');
    const existing = await this.prisma.commentReaction.findUnique({
      where: { userId_commentId: { userId, commentId } },
    });

    if (existing) {
      if (existing.reactionType !== reactionType) {
        await this.prisma.commentReaction.update({
          where: { id: existing.id },
          data: { reactionType: reactionType as ReactionType },
        });

        // Emit socket event for comment reaction update
        await this.emitSocialEvent(
          SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_UPDATED,
          {
            commentId,
            postId: comment.postId,
            userId,
            reactionType,
            previousReactionType: existing.reactionType,
            authorId: comment.authorId,
          },
          undefined, // Send to all users viewing this post
          true, // Broadcast to all for real-time updates
        );
      }
      return { updated: true };
    }

    await this.prisma.$transaction([
      this.prisma.commentReaction.create({
        data: {
          commentId,
          userId,
          reactionType: reactionType as ReactionType,
        },
      }),
      this.prisma.comment.update({
        where: { id: commentId },
        data: { reactionsCount: { increment: 1 } },
      }),
    ]);

    // Send notification to comment author (existing logic)
    if (comment.authorId !== userId) {
      await this.notifyUsers(
        NotificationType.COMMENT_LIKED,
        [comment.authorId],
        {
          title: 'Your comment received a reaction',
          message: 'Someone reacted to your comment',
          data: { commentId, postId: comment.postId },
          sourceUserId: userId,
          sourceType: 'comment_reaction',
          sourceId: commentId,
        },
      );
    }

    // Emit socket event for new comment reaction
    await this.emitSocialEvent(
      SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_ADDED,
      {
        commentId,
        postId: comment.postId,
        userId,
        reactionType,
        authorId: comment.authorId,
      },
      undefined, // Send to all users viewing this post
      true, // Broadcast to all for real-time updates
    );

    return { created: true };
  }

  async removeCommentReaction(commentId: string, userId: string) {
    console.log(`🎯 SOCIAL SERVICE: removeCommentReaction called`, {
      commentId,
      userId,
    });

    const existing = await this.prisma.commentReaction.findUnique({
      where: { userId_commentId: { userId, commentId } },
    });
    if (!existing) return { removed: false };

    // Get comment info for socket event
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
    });

    await this.prisma.$transaction([
      this.prisma.commentReaction.delete({ where: { id: existing.id } }),
      this.prisma.comment.update({
        where: { id: commentId },
        data: { reactionsCount: { decrement: 1 } },
      }),
    ]);

    // Emit socket event for removed comment reaction
    if (comment) {
      await this.emitSocialEvent(
        SOCIAL_EVENT_PATTERNS.COMMENT_REACTION_REMOVED,
        {
          commentId,
          postId: comment.postId,
          userId,
          reactionType: existing.reactionType,
          authorId: comment.authorId,
        },
        undefined, // Send to all users viewing this post
        true, // Broadcast to all for real-time updates
      );
    }

    return { removed: true };
  }

  async getPostReactions(postId: string): Promise<PostReactionsResponseDto> {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');

    // Get all reactions for this post
    const reactions = await this.prisma.postReaction.findMany({
      where: { postId },
      orderBy: { createdAt: 'desc' },
    });

    // Create reaction counts by type
    const reactionCounts = reactions.reduce(
      (acc, reaction) => {
        const type = reaction.reactionType as ReactionTypeDto;
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      },
      {} as Record<ReactionTypeDto, number>,
    );

    // Get unique user IDs
    const userIds = [...new Set(reactions.map((r) => r.userId))];

    // Fetch user information from user service using bulk lookup
    const userMap = new Map<string, UserData>();

    if (userIds.length > 0) {
      // Process in batches to avoid overwhelming the user service
      const BATCH_SIZE = 100; // Reasonable batch size
      const batches = [];

      for (let i = 0; i < userIds.length; i += BATCH_SIZE) {
        batches.push(userIds.slice(i, i + BATCH_SIZE));
      }

      try {
        // Process all batches in parallel
        const batchPromises = batches.map((batch) =>
          this.microserviceClient.sendAndWrap(
            this.userService,
            USER_PATTERNS.USER_BULK_FIND_BY_IDS,
            batch,
            { operation: 'bulk get users for reactions' },
          ),
        );

        const batchResponses = await Promise.allSettled(batchPromises);

        batchResponses.forEach((response) => {
          if (
            response.status === 'fulfilled' &&
            Array.isArray(response.value.data)
          ) {
            response.value.data.forEach((userData: UserData) => {
              userMap.set(userData.id, userData);
            });
          }
        });
      } catch (error) {
        console.warn('Failed to fetch bulk user data for reactions:', error);
      }
    }

    // Map to DTO format
    const reactionUsers: PostReactionUserDto[] = reactions.map((reaction) => {
      const user = userMap.get(reaction.userId);
      return {
        id: reaction.userId,
        nickname: user?.nickname ?? user?.email?.split('@')[0] ?? 'Unknown',
        profilePictureUrl: user?.profilePictureUrl,
        reactionType: reaction.reactionType as ReactionTypeDto,
        createdAt: reaction.createdAt,
      };
    });

    return {
      postId,
      totalCount: reactions.length,
      reactionCounts,
      reactions: reactionUsers,
    };
  }

  private async getReactionBreakdown(
    postId: string,
  ): Promise<Record<ReactionTypeDto, number>> {
    const reactions = await this.prisma.postReaction.groupBy({
      by: ['reactionType'],
      where: { postId },
      _count: {
        reactionType: true,
      },
    });

    return reactions.reduce(
      (acc, reaction) => {
        acc[reaction.reactionType as ReactionTypeDto] =
          reaction._count.reactionType;
        return acc;
      },
      {} as Record<ReactionTypeDto, number>,
    );
  }

  /**
   * Moderate post content synchronously
   */
  private async moderatePostSync(
    postId: string,
    content: string,
    authorId: string,
  ): Promise<ContentModeration> {
    try {
      // Emit moderation started event
      await this.emitSocialEvent(
        SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_STARTED,
        {
          contentId: postId,
          contentType: 'post',
          authorId,
        },
        [authorId],
      );

      const context: ModerationContext = {
        contentType: 'post',
        authorId,
      };

      const moderationResult = await this.moderationService.moderateContent({
        contentId: postId,
        content,
        context,
      });

      // Emit appropriate completion event based on decision
      let eventType: string;
      switch (moderationResult.decision) {
        case 'APPROVED':
          eventType = SOCIAL_EVENT_PATTERNS.CONTENT_APPROVED;
          break;
        case 'REJECTED':
          eventType = SOCIAL_EVENT_PATTERNS.CONTENT_REJECTED;
          break;
        case 'FLAGGED':
          eventType = SOCIAL_EVENT_PATTERNS.CONTENT_FLAGGED;
          break;
        default:
          eventType = SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_COMPLETED;
      }

      await this.emitSocialEvent(
        eventType,
        {
          contentId: postId,
          contentType: 'post',
          authorId,
          decision: String(moderationResult.decision),
          confidence: Number(moderationResult.confidence ?? 0),
          explanation: String(moderationResult.explanation ?? ''),
          reviewRequired: Boolean(moderationResult.reviewRequired),
        },
        [authorId],
      );

      return moderationResult;
    } catch (error) {
      console.error('Error during post moderation:', error);

      // Emit moderation failed event
      await this.emitSocialEvent(
        SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_FAILED,
        {
          contentId: postId,
          contentType: 'post',
          authorId,
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        [authorId],
      );

      // Re-throw the error so the calling method can handle it
      throw error;
    }
  }

  /**
   * Moderate comment content synchronously
   */
  private async moderateCommentSync(
    commentId: string,
    content: string,
    authorId: string,
    parentContent?: string,
  ): Promise<ContentModeration> {
    try {
      // Emit moderation started event
      await this.emitSocialEvent(
        SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_STARTED,
        {
          contentId: commentId,
          contentType: 'comment',
          authorId,
        },
        [authorId],
      );

      const context: ModerationContext = {
        contentType: 'comment',
        authorId,
        parentContent,
      };

      const moderationResult = await this.moderationService.moderateContent({
        contentId: commentId,
        content,
        context,
      });

      // Emit appropriate completion event based on decision
      let eventType: string;
      switch (moderationResult.decision) {
        case 'APPROVED':
          eventType = SOCIAL_EVENT_PATTERNS.CONTENT_APPROVED;
          break;
        case 'REJECTED':
          eventType = SOCIAL_EVENT_PATTERNS.CONTENT_REJECTED;
          break;
        case 'FLAGGED':
          eventType = SOCIAL_EVENT_PATTERNS.CONTENT_FLAGGED;
          break;
        default:
          eventType = SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_COMPLETED;
      }

      await this.emitSocialEvent(
        eventType,
        {
          contentId: commentId,
          contentType: 'comment',
          authorId,
          decision: String(moderationResult.decision),
          confidence: Number(moderationResult.confidence ?? 0),
          explanation: String(moderationResult.explanation ?? ''),
          reviewRequired: Boolean(moderationResult.reviewRequired),
        },
        [authorId],
      );

      return moderationResult;
    } catch (error) {
      console.error('Error during comment moderation:', error);

      // Emit moderation failed event
      await this.emitSocialEvent(
        SOCIAL_EVENT_PATTERNS.CONTENT_MODERATION_FAILED,
        {
          contentId: commentId,
          contentType: 'comment',
          authorId,
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        [authorId],
      );

      // Re-throw the error so the calling method can handle it
      throw error;
    }
  }

  async getTrendingHashtags(
    limit = 10,
  ): Promise<Array<{ tag: string; count: number }>> {
    // Get hashtags with post counts from the last 7 days for trending calculation
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const trendingHashtags = await this.prisma.hashtag.findMany({
      select: {
        tag: true,
        posts: {
          select: {
            post: {
              select: {
                createdAt: true,
                visibility: true,
                deletedAt: true,
              },
            },
          },
          where: {
            post: {
              createdAt: { gte: sevenDaysAgo },
              deletedAt: null,
              visibility: 'PUBLIC', // Only count public posts for trending
            },
          },
        },
      },
      orderBy: {
        posts: {
          _count: 'desc',
        },
      },
      take: limit * 2, // Get more to filter properly
    });

    // Calculate actual counts and filter
    const hashtagsWithCounts = trendingHashtags
      .map((hashtag) => ({
        tag: hashtag.tag,
        count: hashtag.posts.length,
      }))
      .filter((hashtag) => hashtag.count > 0) // Only include hashtags with recent posts
      .slice(0, limit); // Take the requested limit

    return hashtagsWithCounts;
  }

  async getPostsByHashtag(
    hashtag: string,
    currentUserId?: string,
    cursor?: string,
    limit = 20,
  ): Promise<PostListResponseDto> {
    // Find the hashtag
    const hashtagRecord = await this.prisma.hashtag.findUnique({
      where: { tag: hashtag.toLowerCase() },
    });

    if (!hashtagRecord) {
      return {
        posts: [],
        hasMore: false,
        nextCursor: undefined,
      };
    }

    // Handle cursor for pagination
    let cursorCreatedAt: Date | null = null;
    if (cursor) {
      const cursorPost = await this.prisma.post.findUnique({
        where: { id: cursor },
      });
      cursorCreatedAt = cursorPost?.createdAt ?? null;
    }

    // Build where clause for post visibility
    const where: {
      postHashtags: {
        some: {
          hashtagId: string;
        };
      };
      deletedAt: Date | null;
      createdAt?: { lt: Date };
      visibility?: { in: PostVisibilityDto[] };
    } = {
      postHashtags: {
        some: {
          hashtagId: hashtagRecord.id,
        },
      },
      deletedAt: null,
    };

    if (cursorCreatedAt) {
      where.createdAt = { lt: cursorCreatedAt };
    }

    // Apply visibility filtering
    if (!currentUserId) {
      // Not logged in - only show PUBLIC posts
      where.visibility = { in: [PostVisibilityDto.PUBLIC] };
    } else {
      // Logged in - show PUBLIC and posts from friends/followed users
      // For now, we'll show PUBLIC and FOLLOWERS posts
      // TODO: Add relationship checking for FRIENDS posts
      where.visibility = {
        in: [PostVisibilityDto.PUBLIC, PostVisibilityDto.FOLLOWERS],
      };
    }

    // Get posts
    const posts = await this.prisma.post.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      include: {
        media: true,
        tags: true,
      },
    });

    const hasMore = posts.length > limit;
    const slice = hasMore ? posts.slice(0, limit) : posts;
    const nextCursor = hasMore ? slice[slice.length - 1].id : undefined;

    // Get user reactions if logged in
    const postIds = slice.map((p) => p.id);
    let userReactions: { postId: string; reactionType: ReactionType }[] = [];

    if (currentUserId && postIds.length > 0) {
      userReactions = await this.prisma.postReaction.findMany({
        where: {
          postId: { in: postIds },
          userId: currentUserId,
        },
        select: { postId: true, reactionType: true },
      });
    }

    // Create reaction map
    const reactionMap = new Map<string, ReactionTypeDto>();
    userReactions.forEach((r) => {
      reactionMap.set(r.postId, r.reactionType as ReactionTypeDto);
    });

    // Fetch original posts for shared/quoted posts (handling nested shares)
    const originalPostsMap = new Map<string, PostResponseDto>();
    const originalPostIds = slice
      .filter((p) => p.originalPostId)
      .map((p) => p.originalPostId!);

    if (originalPostIds.length > 0) {
      // For bulk operations, use the individual recursive method for each post
      const originalPostPromises = originalPostIds.map(async (originalId) => {
        const originalPost = await this.fetchOriginalPost(originalId);
        return { originalId, originalPost };
      });

      const originalPostResults = await Promise.all(originalPostPromises);
      originalPostResults.forEach(({ originalId, originalPost }) => {
        if (originalPost) {
          originalPostsMap.set(originalId, originalPost);
        }
      });
    }

    // Bulk fetch author information for all posts
    const authorIds = [...new Set(slice.map((p) => p.authorId))];
    const authorsResponse = await this.microserviceClient.sendAndWrap(
      this.userService,
      USER_PATTERNS.USER_BULK_FIND_BY_IDS,
      authorIds,
      { operation: 'bulk fetch hashtag post authors' },
    );

    // Create author map for quick lookup
    const authorMap = new Map<string, UserResponseDto>();
    if (authorsResponse.data && Array.isArray(authorsResponse.data)) {
      authorsResponse.data.forEach((author: UserResponseDto) => {
        authorMap.set(author.id, author);
      });
    }

    // Map posts to DTOs
    const postDtos = slice
      .map((post) => {
        const author = authorMap.get(post.authorId);
        if (!author) {
          console.warn(
            `Author not found for hashtag post ${post.id}, authorId: ${post.authorId}`,
          );
          return null;
        }
        return this.mapPostToDto(
          post,
          author,
          post.media,
          post.tags,
          reactionMap.get(post.id),
          undefined, // reactionBreakdown
          post.originalPostId
            ? originalPostsMap.get(post.originalPostId)
            : undefined,
        );
      })
      .filter(Boolean) as PostResponseDto[]; // Filter out null entries

    return {
      posts: postDtos,
      hasMore,
      nextCursor,
    };
  }

  // ============================================================
  // Tag Approval Methods
  // ============================================================

  /**
   * Approve a tag - Called by the tagged user to give consent
   */
  async approveTag(tagId: string, userId: string): Promise<any> {
    const tag = await this.prisma.postTag.findUnique({
      where: { id: tagId },
      include: { post: true },
    });

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    if (tag.taggedUserId !== userId) {
      throw new ForbiddenException(
        'You can only approve tags where you are tagged',
      );
    }

    if (tag.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(
        `Tag already ${tag.status === 'APPROVED' ? 'approved' : 'rejected'}`,
      );
    }

    const updatedTag = await this.prisma.postTag.update({
      where: { id: tagId },
      data: {
        status: 'APPROVED',
        respondedAt: new Date(),
      },
    });

    const allTagsApproved = await this.areAllTagsApproved(tag.postId);

    if (allTagsApproved) {
      await this.notifyUsers(
        NotificationType.POST_VISIBLE,
        [tag.post.authorId],
        {
          title: 'Post Now Visible',
          message:
            'All tags have been approved. Your post is now visible to everyone',
          data: { postId: tag.postId },
          sourceType: 'post',
          sourceId: tag.postId,
        },
      );
    }

    return {
      success: true,
      message: 'Tag approved successfully',
      tag: {
        id: updatedTag.id,
        postId: updatedTag.postId,
        taggedUserId: updatedTag.taggedUserId,
        status: updatedTag.status,
        respondedAt: updatedTag.respondedAt,
      },
    };
  }

  /**
   * Reject a tag - Called by the tagged user to refuse consent
   */
  async rejectTag(tagId: string, userId: string): Promise<any> {
    const tag = await this.prisma.postTag.findUnique({
      where: { id: tagId },
      include: { post: true },
    });

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    if (tag.taggedUserId !== userId) {
      throw new ForbiddenException(
        'You can only reject tags where you are tagged',
      );
    }

    if (tag.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(
        `Tag already ${tag.status === 'APPROVED' ? 'approved' : 'rejected'}`,
      );
    }

    const updatedTag = await this.prisma.postTag.update({
      where: { id: tagId },
      data: {
        status: 'REJECTED',
        respondedAt: new Date(),
      },
    });

    if (tag.post.moderationId) {
      await this.prisma.contentModeration.update({
        where: { id: tag.post.moderationId },
        data: {
          decision: ModerationDecision.REJECTED,
          explanation: 'Post rejected because a tagged user declined the tag',
        },
      });
    }

    await this.notifyUsers(
      NotificationType.POST_REJECTED,
      [tag.post.authorId],
      {
        title: 'Post Rejected',
        message:
          'Your post was rejected because a tagged user declined the tag',
        data: { postId: tag.postId, tagId: tag.id },
        sourceType: 'post',
        sourceId: tag.postId,
      },
    );

    return {
      success: true,
      message: 'Tag rejected successfully',
      tag: {
        id: updatedTag.id,
        postId: updatedTag.postId,
        taggedUserId: updatedTag.taggedUserId,
        status: updatedTag.status,
        respondedAt: updatedTag.respondedAt,
      },
    };
  }

  /**
   * Get posts where user is tagged with pending approval
   */
  async getPendingTaggedPosts(userId: string): Promise<PostResponseDto[]> {
    const pendingTags = await this.prisma.postTag.findMany({
      where: {
        taggedUserId: userId,
        status: 'PENDING_APPROVAL',
      },
      include: {
        post: {
          include: {
            media: true,
            tags: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const postDtos: PostResponseDto[] = [];

    for (const tag of pendingTags) {
      // Fetch author information
      const author = await this.microserviceClient.sendAndWrap<UserResponseDto>(
        this.userService,
        USER_PATTERNS.USER_FIND_BY_ID,
        tag.post.authorId,
        { operation: 'fetch pending post author' },
      );

      if (!author.success || !author.data) continue;

      const postDto = this.mapPostToDto(
        tag.post,
        author.data,
        tag.post.media,
        tag.post.tags,
      );
      postDtos.push(postDto);
    }

    return postDtos;
  }
}
