import { MicroserviceClient, NotificationType } from '@app/common';
import {
  MICROSERVICE_TOKENS,
  NOTIFICATION_PATTERNS,
  USER_PATTERNS,
} from '@app/microservices';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import OpenAI from 'openai';
import { PrismaService } from '../database/prisma.service';
import {
  ContentModeration,
  ModerationDecision,
  ModerationReason,
  ModerationStatus,
} from '../generated/prisma';
import {
  GPTModerationResult,
  ModerationContext,
  ModerationRequestData,
  ModerationResult,
  OpenAIModerationResult,
} from './moderation.types';

interface UserData {
  id: string;
  nickname?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
}

interface EnrichedContentModeration extends ContentModeration {
  author: {
    id: string;
    nickname?: string;
    firstName?: string;
    lastName?: string;
    fullName?: string;
  } | null;
  media?: Array<{
    id: string;
    fileKey: string;
    url: string;
    type: string;
    order: number;
  }>;
}

@Injectable()
export class ModerationService {
  private readonly logger = new Logger(ModerationService.name);
  private readonly openai: OpenAI;
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.NOTIFICATION_SERVICE)
    private readonly notificationService: ClientProxy,
  ) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!apiKey) {
      this.logger.error('OPENAI_API_KEY not found in environment variables');
      throw new Error('OpenAI API key is required for moderation service');
    }

    this.openai = new OpenAI({
      apiKey,
    });

    this.logger.log('Moderation service initialized with OpenAI integration');
  }

  async moderateContent(
    data: ModerationRequestData,
  ): Promise<ContentModeration> {
    const { contentId, content, context } = data;

    this.logger.debug(`Moderating ${context.contentType} content`, {
      contentLength: content.length,
      authorId: context.authorId,
      contentType: context.contentType,
      contentId,
    });

    const startTime = Date.now();

    const moderationRecord = await this.prisma.contentModeration.create({
      data: {
        contentId,
        contentType: context.contentType,
        authorId: context.authorId,
        content,
        status: ModerationStatus.PROCESSING,
        decision: ModerationDecision.PENDING,
        aiProvider: 'openai',
        aiModel: 'gpt-4o-mini',
      },
    });

    try {
      // MODERATION TEMPORARILY DISABLED - AUTO-APPROVE ALL CONTENT
      // TODO: Re-enable moderation when timeout issues are resolved

      // const openaiModeration = await this.openai.moderations.create({
      //   input: content,
      // });

      // const moderationResult = openaiModeration.results[0];

      // if (moderationResult.flagged) {
      //   const rejectionResult = this.createRejectionResult(
      //     moderationResult as unknown as OpenAIModerationResult,
      //     content,
      //     context,
      //   );
      //   return await this.updateModerationRecord(
      //     moderationRecord.id,
      //     rejectionResult,
      //     startTime,
      //   );
      // }

      // const gptAnalysis = await this.analyzeContentWithGPT(content, context);

      // MANUAL REVIEW: Leave content pending for admin approval
      const processingTime = Date.now() - startTime;
      return await this.prisma.contentModeration.update({
        where: { id: moderationRecord.id },
        data: {
          status: ModerationStatus.PENDING,
          decision: ModerationDecision.PENDING,
          explanation: 'Awaiting manual review by admin',
          reviewRequired: true,
          suggestedAction: 'Manual review required',
          moderatedAt: new Date(),
          processingTime,
        },
      });
    } catch (error) {
      this.logger.error('Error during content moderation', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        contentType: context.contentType,
        authorId: context.authorId,
        contentId,
      });

      const failsafeResult: ModerationResult = {
        decision: ModerationDecision.FLAGGED,
        confidence: 0.0,
        reasons: [ModerationReason.OTHER],
        explanation:
          'Moderation service temporarily unavailable. Content flagged for manual review.',
        reviewRequired: true,
        suggestedAction: 'Manual review required due to service error',
      };

      return await this.updateModerationRecord(
        moderationRecord.id,
        failsafeResult,
        startTime,
        ModerationStatus.FAILED,
      );
    }
  }

  private async analyzeContentWithGPT(
    content: string,
    context: ModerationContext,
  ): Promise<ModerationResult> {
    const systemPrompt = this.buildSystemPrompt(context);
    const userPrompt = this.buildUserPrompt(content, context);

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        functions: [
          {
            name: 'moderate_content',
            description: 'Analyze content and provide moderation decision',
            parameters: {
              type: 'object',
              properties: {
                decision: {
                  type: 'string',
                  enum: ['APPROVED', 'REJECTED', 'FLAGGED'],
                  description: 'The moderation decision',
                },
                confidence: {
                  type: 'number',
                  minimum: 0,
                  maximum: 1,
                  description: 'Confidence level in the decision (0-1)',
                },
                reasons: {
                  type: 'array',
                  items: {
                    type: 'string',
                    enum: [
                      'HATE_SPEECH',
                      'HARASSMENT',
                      'VIOLENCE',
                      'SELF_HARM',
                      'SEXUAL_CONTENT',
                      'SPAM',
                      'MISINFORMATION',
                      'IMPERSONATION',
                      'PRIVACY_VIOLATION',
                      'COPYRIGHT',
                      'INAPPROPRIATE_LANGUAGE',
                      'OFF_TOPIC',
                      'OTHER',
                    ],
                  },
                  description: 'Reasons for the decision',
                },
                explanation: {
                  type: 'string',
                  description: 'Detailed explanation of the decision',
                },
                suggestedAction: {
                  type: 'string',
                  description: 'Suggested action for the content',
                },
                reviewRequired: {
                  type: 'boolean',
                  description: 'Whether manual review is required',
                },
              },
              required: [
                'decision',
                'confidence',
                'reasons',
                'explanation',
                'reviewRequired',
              ],
            },
          },
        ],
        function_call: { name: 'moderate_content' },
        temperature: 0.1,
      });

      const functionCall = completion.choices[0]?.message?.function_call;
      if (!functionCall || functionCall.name !== 'moderate_content') {
        throw new Error('Invalid function call response from OpenAI');
      }

      const result = JSON.parse(functionCall.arguments) as GPTModerationResult;

      return {
        decision: result.decision as ModerationDecision,
        confidence: result.confidence,
        reasons: result.reasons.map((reason) => reason as ModerationReason),
        explanation: result.explanation,
        suggestedAction: result.suggestedAction,
        reviewRequired: result.reviewRequired,
      };
    } catch (error) {
      this.logger.error('Error in GPT content analysis', {
        error: error instanceof Error ? error.message : String(error),
        contentType: context.contentType,
      });

      return {
        decision: ModerationDecision.FLAGGED,
        confidence: 0.5,
        reasons: [ModerationReason.OTHER],
        explanation:
          'Unable to analyze content properly. Flagged for manual review.',
        reviewRequired: true,
        suggestedAction: 'Manual review required',
      };
    }
  }

  private createRejectionResult(
    moderationResult: OpenAIModerationResult,
    content: string,
    context: ModerationContext,
  ): ModerationResult {
    console.log(context);
    const flaggedCategories = Object.keys(moderationResult.categories).filter(
      (category) => moderationResult.categories[category],
    );

    const reasons: ModerationReason[] = [];
    let explanation = `${content} violates community guidelines: `;

    if (moderationResult.categories.hate) {
      reasons.push(ModerationReason.HATE_SPEECH);
      explanation += 'hate speech, ';
    }
    if (moderationResult.categories.harassment) {
      reasons.push(ModerationReason.HARASSMENT);
      explanation += 'harassment, ';
    }
    if (moderationResult.categories.violence) {
      reasons.push(ModerationReason.VIOLENCE);
      explanation += 'violence, ';
    }
    if (moderationResult.categories['self-harm']) {
      reasons.push(ModerationReason.SELF_HARM);
      explanation += 'self-harm, ';
    }
    if (moderationResult.categories.sexual) {
      reasons.push(ModerationReason.SEXUAL_CONTENT);
      explanation += 'sexual content, ';
    }

    explanation = `${explanation.slice(0, -2)}.`;

    const categoryScores = Object.values(moderationResult.category_scores);
    const maxConfidence =
      categoryScores.length > 0 ? Math.max(...categoryScores) : 0.8;

    return {
      decision: ModerationDecision.REJECTED,
      confidence: maxConfidence,
      reasons: reasons.length > 0 ? reasons : [ModerationReason.OTHER],
      explanation,
      flaggedCategories,
      reviewRequired: false,
      suggestedAction: 'Content should be removed or edited before posting',
    };
  }

  private async updateModerationRecord(
    moderationId: string,
    result: ModerationResult,
    startTime: number,
    status?: ModerationStatus,
  ): Promise<ContentModeration> {
    const processingTime = Date.now() - startTime;

    // Determine the status based on the decision if not explicitly provided
    let finalStatus = status;
    if (!finalStatus) {
      switch (result.decision) {
        case ModerationDecision.APPROVED:
          finalStatus = ModerationStatus.COMPLETED;
          break;
        case ModerationDecision.REJECTED:
        case ModerationDecision.FLAGGED:
          finalStatus = ModerationStatus.COMPLETED; // Still completed, but with rejection/flag decision
          break;
        default:
          finalStatus = ModerationStatus.COMPLETED;
      }
    }

    return await this.prisma.contentModeration.update({
      where: { id: moderationId },
      data: {
        status: finalStatus,
        decision: result.decision,
        confidence: result.confidence,
        reasons: result.reasons,
        explanation: result.explanation,
        flaggedCategories: result.flaggedCategories ?? [],
        suggestedAction: result.suggestedAction,
        reviewRequired: result.reviewRequired,
        moderatedBy: 'ai',
        moderatedAt: new Date(),
        processingTime,
      },
    });
  }

  /**
   * Admin manually approves content
   */
  async approveContent(
    moderationId: string,
    adminUserId: string,
  ): Promise<ContentModeration> {
    const moderation = await this.prisma.contentModeration.findUnique({
      where: { id: moderationId },
    });

    if (!moderation) {
      throw new Error('Moderation record not found');
    }

    this.logger.log(
      `Admin ${adminUserId} approving content ${moderation.contentId}`,
    );

    const updatedModeration = await this.prisma.contentModeration.update({
      where: { id: moderationId },
      data: {
        decision: ModerationDecision.APPROVED,
        status: ModerationStatus.COMPLETED,
        reviewedBy: adminUserId,
        reviewedAt: new Date(),
        explanation: 'Content manually approved by admin',
        suggestedAction: 'Content approved for publication',
      },
    });

    if (moderation.contentType === 'post') {
      // Update the post's moderationStatus so it appears in the feed
      await this.prisma.post.update({
        where: { id: moderation.contentId },
        data: { moderationStatus: ModerationStatus.COMPLETED },
      });

      await this.sendPostApprovedNotifications(
        moderation.contentId,
        moderation.authorId,
      );
    }

    return updatedModeration;
  }

  private async sendPostApprovedNotifications(
    postId: string,
    authorId: string,
  ): Promise<void> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: {
        tags: true,
        mentions: true,
      },
    });

    if (!post) return;

    const taggedUserIds = post.tags.map((t) => t.taggedUserId);
    const mentionedUserIds = post.mentions.map((m) => m.mentionedUserId);

    if (taggedUserIds.length) {
      await this.notifyUsers(NotificationType.USER_TAGGED, taggedUserIds, {
        title: 'You were tagged in a post',
        message: 'A user tagged you in a post',
        data: { postId: post.id },
        sourceUserId: authorId,
        sourceType: 'post',
        sourceId: post.id,
      });
    }

    const mentionRecipients = mentionedUserIds.filter(
      (u) => !taggedUserIds.includes(u),
    );

    if (mentionRecipients.length) {
      await this.notifyUsers(
        NotificationType.USER_MENTIONED,
        mentionRecipients,
        {
          title: 'You were mentioned in a post',
          message: 'A user mentioned you in a post',
          data: { postId: post.id },
          sourceUserId: authorId,
          sourceType: 'post',
          sourceId: post.id,
        },
      );
    }

    await this.notifyUsers(NotificationType.POST_APPROVED, [authorId], {
      title: 'Post Approved',
      message: 'Your post has been approved by an admin',
      data: { postId: post.id },
      sourceType: 'post',
      sourceId: post.id,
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
            { operation: 'create moderation notification' },
          )
          .catch((error) => {
            this.logger.error(
              `Failed to send notification to ${userId}`,
              error,
            );
          }),
      ),
    );
  }

  /**
   * Admin manually rejects content
   */
  async rejectContent(
    moderationId: string,
    adminUserId: string,
    reason?: string,
  ): Promise<ContentModeration> {
    const moderation = await this.prisma.contentModeration.findUnique({
      where: { id: moderationId },
    });

    if (!moderation) {
      throw new Error('Moderation record not found');
    }

    this.logger.log(
      `Admin ${adminUserId} rejecting content ${moderation.contentId}`,
    );

    return await this.prisma.contentModeration.update({
      where: { id: moderationId },
      data: {
        decision: ModerationDecision.REJECTED,
        status: ModerationStatus.COMPLETED,
        reviewedBy: adminUserId,
        reviewedAt: new Date(),
        explanation: reason ?? 'Content manually rejected by admin',
        suggestedAction: 'Content should not be published',
      },
    });
  }

  /**
   * Get all pending content for admin review with author info
   */
  async getPendingContent(
    contentType?: 'post' | 'comment',
    limit = 50,
  ): Promise<EnrichedContentModeration[]> {
    const moderations = await this.prisma.contentModeration.findMany({
      where: {
        decision: ModerationDecision.PENDING,
        ...(contentType && { contentType }),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    // Get unique author IDs and content IDs for posts
    const authorIds = [...new Set(moderations.map((m) => m.authorId))];
    const postContentIds = moderations
      .filter((m) => m.contentType === 'post')
      .map((m) => m.contentId);

    // Fetch author information
    const userMap = new Map<string, UserData>();
    if (authorIds.length > 0) {
      try {
        const result = await this.microserviceClient.sendAndWrap(
          this.userService,
          USER_PATTERNS.USER_BULK_FIND_BY_IDS,
          authorIds,
          { operation: 'get authors for pending content' },
        );

        if (result.success && Array.isArray(result.data)) {
          result.data.forEach((user: UserData) => {
            userMap.set(user.id, user);
          });
        }
      } catch (error) {
        this.logger.warn('Failed to fetch authors for moderation', error);
      }
    }

    // Fetch media for posts
    const mediaMap = new Map<string, Array<any>>();
    if (postContentIds.length > 0) {
      try {
        const postMedia = await this.prisma.postMedia.findMany({
          where: { postId: { in: postContentIds } },
          orderBy: { order: 'asc' },
        });

        postMedia.forEach((media) => {
          if (!mediaMap.has(media.postId)) {
            mediaMap.set(media.postId, []);
          }
          mediaMap.get(media.postId)?.push({
            id: media.id,
            fileKey: media.fileKey,
            url: media.url,
            type: media.type,
            order: media.order,
          });
        });
      } catch (error) {
        this.logger.warn('Failed to fetch media for pending posts', error);
      }
    }

    // Fetch tags for posts
    const tagMap = new Map<string, Array<any>>();
    const taggedUserIds = new Set<string>();
    if (postContentIds.length > 0) {
      try {
        const postTags = await this.prisma.postTag.findMany({
          where: { postId: { in: postContentIds } },
        });

        postTags.forEach((tag) => {
          taggedUserIds.add(tag.taggedUserId);
          if (!tagMap.has(tag.postId)) {
            tagMap.set(tag.postId, []);
          }
          tagMap.get(tag.postId)?.push({
            id: tag.id,
            userId: tag.taggedUserId,
            status: tag.status,
            respondedAt: tag.respondedAt,
          });
        });
      } catch (error) {
        this.logger.warn('Failed to fetch tags for pending posts', error);
      }
    }

    // Fetch tagged user information
    const taggedUserMap = new Map<string, UserData>();
    if (taggedUserIds.size > 0) {
      try {
        const result = await this.microserviceClient.sendAndWrap(
          this.userService,
          USER_PATTERNS.USER_BULK_FIND_BY_IDS,
          Array.from(taggedUserIds),
          { operation: 'get tagged users for pending content' },
        );

        if (result.success && Array.isArray(result.data)) {
          result.data.forEach((user: UserData) => {
            taggedUserMap.set(user.id, user);
          });
        }
      } catch (error) {
        this.logger.warn('Failed to fetch tagged users for moderation', error);
      }
    }

    // Enrich with author info, media, and tags
    return moderations.map((mod) => {
      const user = userMap.get(mod.authorId);
      const media =
        mod.contentType === 'post' ? mediaMap.get(mod.contentId) : undefined;
      const rawTags =
        mod.contentType === 'post' ? tagMap.get(mod.contentId) : undefined;

      // Enrich tags with user information
      const tags = rawTags?.map((tag) => {
        const taggedUser = taggedUserMap.get(tag.userId);
        return {
          id: tag.id,
          userId: tag.userId,
          status: tag.status,
          respondedAt: tag.respondedAt,
          user: taggedUser
            ? {
                id: taggedUser.id,
                nickname: taggedUser.nickname,
                firstName: taggedUser.firstName,
                lastName: taggedUser.lastName,
                fullName: taggedUser.fullName,
              }
            : null,
        };
      });

      return {
        ...mod,
        author: user
          ? {
              id: user.id,
              nickname: user.nickname,
              firstName: user.firstName,
              lastName: user.lastName,
              fullName: user.fullName,
            }
          : null,
        media,
        tags,
      };
    });
  }

  private buildSystemPrompt(context: ModerationContext): string {
    return `You are a content moderator for a social media platform. Your role is to analyze ${context.contentType} content and determine if it violates community guidelines.

COMMUNITY GUIDELINES:
1. No hate speech, harassment, or bullying
2. No violence, threats, or self-harm content
3. No spam, scams, or misleading information
4. No inappropriate sexual content
5. No impersonation or privacy violations
6. No copyright infringement
7. Maintain respectful and constructive discourse

MODERATION DECISIONS:
- APPROVED: Content is acceptable and follows guidelines
- REJECTED: Content clearly violates guidelines and should be removed
- FLAGGED: Content is borderline or requires human review

CONTEXT CONSIDERATIONS:
- Content type: ${context.contentType}
- Consider context and intent, not just keywords
- Account for cultural differences and nuances
- Be more lenient with creative expression and humor
- Consider if content adds value to discussions

${
  context.userHistory
    ? `USER HISTORY:
- Previous violations: ${context.userHistory.previousViolations}
- Account age: ${context.userHistory.accountAge} days
- Verified account: ${context.userHistory.isVerified}
`
    : ''
}

Analyze the content carefully and provide a thorough, fair assessment. When in doubt, err on the side of flagging for human review rather than outright rejection.`;
  }

  private buildUserPrompt(content: string, context: ModerationContext): string {
    let prompt = `Please analyze this ${context.contentType} content:\n\n"${content}"`;

    if (context.parentContent && context.contentType === 'comment') {
      prompt += `\n\nThis is a comment on the following post:\n"${context.parentContent}"`;
    }

    prompt += `\n\nProvide your moderation decision using the moderate_content function. Be thorough in your explanation and consider the full context.`;

    return prompt;
  }

  async getModerationByContentId(
    contentId: string,
    contentType: 'post' | 'comment',
  ): Promise<ContentModeration | null> {
    return await this.prisma.contentModeration.findFirst({
      where: {
        contentId,
        contentType,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getModerationStats(): Promise<{
    totalModerated: number;
    approved: number;
    rejected: number;
    flagged: number;
    averageConfidence: number;
  }> {
    const stats = await this.prisma.contentModeration.groupBy({
      by: ['decision'],
      _count: {
        decision: true,
      },
      _avg: {
        confidence: true,
      },
      where: {
        status: ModerationStatus.COMPLETED,
      },
    });

    const result = {
      totalModerated: 0,
      approved: 0,
      rejected: 0,
      flagged: 0,
      averageConfidence: 0,
    };

    let totalConfidence = 0;
    let confidenceCount = 0;

    stats.forEach((stat) => {
      const count = stat._count.decision;
      result.totalModerated += count;

      switch (stat.decision) {
        case ModerationDecision.APPROVED:
          result.approved = count;
          break;
        case ModerationDecision.REJECTED:
          result.rejected = count;
          break;
        case ModerationDecision.FLAGGED:
          result.flagged = count;
          break;
      }

      if (stat._avg.confidence !== null) {
        totalConfidence += stat._avg.confidence * count;
        confidenceCount += count;
      }
    });

    result.averageConfidence =
      confidenceCount > 0 ? totalConfidence / confidenceCount : 0;

    return result;
  }

  async moderateContentBatch(
    contentItems: ModerationRequestData[],
  ): Promise<ContentModeration[]> {
    this.logger.debug(`Batch moderating ${contentItems.length} items`);

    const BATCH_SIZE = 5;
    const results: ContentModeration[] = [];

    for (let i = 0; i < contentItems.length; i += BATCH_SIZE) {
      const batch = contentItems.slice(i, i + BATCH_SIZE);
      const batchResults = await Promise.all(
        batch.map((item) => this.moderateContent(item)),
      );
      results.push(...batchResults);
    }

    return results;
  }

  async retryModeration(moderationId: string): Promise<ContentModeration> {
    const moderation = await this.prisma.contentModeration.findUnique({
      where: { id: moderationId },
    });

    if (!moderation) {
      throw new Error('Moderation record not found');
    }

    const context: ModerationContext = {
      contentType: moderation.contentType as 'post' | 'comment',
      authorId: moderation.authorId,
    };

    return await this.moderateContent({
      contentId: moderation.contentId,
      content: moderation.content,
      context,
    });
  }
}
