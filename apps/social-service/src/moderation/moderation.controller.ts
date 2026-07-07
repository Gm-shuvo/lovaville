import { SOCIAL_PATTERNS } from '@app/microservices';
import { Controller, NotFoundException } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { ContentModeration } from '../generated/prisma';
import { ModerationService } from './moderation.service';

@Controller('moderation')
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  /**
   * Get moderation details by content ID
   * Used for displaying violation details to users
   */
  @MessagePattern(SOCIAL_PATTERNS.MODERATION_GET_BY_CONTENT_ID)
  async getModerationByContentId(payload: {
    contentId: string;
    contentType: 'post' | 'comment';
  }): Promise<ContentModeration | null> {
    const { contentId, contentType } = payload;

    const moderation = await this.moderationService.getModerationByContentId(
      contentId,
      contentType,
    );

    if (!moderation) {
      throw new NotFoundException('Moderation record not found');
    }

    // Transform the Prisma model to match the DTO structure
    return {
      ...moderation,
      reasons: moderation.reasons,
      flaggedCategories: moderation.flaggedCategories,
    };
  }

  /**
   * Get moderation statistics
   * For admin/monitoring purposes
   */
  @MessagePattern(SOCIAL_PATTERNS.MODERATION_GET_STATS)
  async getModerationStats() {
    return await this.moderationService.getModerationStats();
  }

  /**
   * Get all pending posts for admin review
   */
  @MessagePattern(SOCIAL_PATTERNS.MODERATION_GET_PENDING_POSTS)
  async getPendingPosts(payload?: {
    limit?: number;
  }): Promise<ContentModeration[]> {
    return await this.moderationService.getPendingContent(
      'post',
      payload?.limit,
    );
  }

  /**
   * Get all pending comments for admin review
   */
  @MessagePattern(SOCIAL_PATTERNS.MODERATION_GET_PENDING_COMMENTS)
  async getPendingComments(payload?: {
    limit?: number;
  }): Promise<ContentModeration[]> {
    return await this.moderationService.getPendingContent(
      'comment',
      payload?.limit,
    );
  }

  /**
   * Admin approves content
   */
  @MessagePattern(SOCIAL_PATTERNS.MODERATION_APPROVE_CONTENT)
  async approveContent(payload: {
    moderationId: string;
    adminUserId: string;
  }): Promise<{ success: boolean; moderation: ContentModeration }> {
    const moderation = await this.moderationService.approveContent(
      payload.moderationId,
      payload.adminUserId,
    );
    return { success: true, moderation };
  }

  /**
   * Admin rejects content
   */
  @MessagePattern(SOCIAL_PATTERNS.MODERATION_REJECT_CONTENT)
  async rejectContent(payload: {
    moderationId: string;
    adminUserId: string;
    reason?: string;
  }): Promise<{ success: boolean; moderation: ContentModeration }> {
    const moderation = await this.moderationService.rejectContent(
      payload.moderationId,
      payload.adminUserId,
      payload.reason,
    );
    return { success: true, moderation };
  }
}
