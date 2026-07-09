import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  CreateRelationshipTagDto,
  RelationshipTagDto,
  RelationshipTagResponseDto,
  RelationshipTagStatusDto,
} from '@app/common';
import { PrismaService } from '../database/prisma.service';
import { NOTIFICATION_PATTERNS } from '@app/microservices';

@Injectable()
export class RelationshipTagService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('NOTIFICATION_SERVICE')
    private readonly notificationClient: ClientProxy,
  ) {}

  async createRelationshipTag(
    userId: string,
    dto: CreateRelationshipTagDto,
  ): Promise<RelationshipTagResponseDto> {
    const { partnerUserId } = dto;

    // Prevent self-tagging
    if (userId === partnerUserId) {
      throw new BadRequestException('Cannot tag yourself as a partner');
    }

    // Check if partner exists
    const partner = await this.prisma.user.findUnique({
      where: { id: partnerUserId },
    });

    if (!partner) {
      throw new NotFoundException('Partner user not found');
    }

    // Delete any existing APPROVED tag for this user (MVP: only one active relationship)
    await this.prisma.relationshipTag.deleteMany({
      where: {
        OR: [
          { userId, status: 'APPROVED' },
          { partnerUserId: userId, status: 'APPROVED' },
        ],
      },
    });

    // Delete any existing PENDING tag for this user
    await this.prisma.relationshipTag.deleteMany({
      where: {
        OR: [
          { userId, partnerUserId },
          { userId: partnerUserId, partnerUserId: userId },
        ],
      },
    });

    // Create new tag
    const tag = await this.prisma.relationshipTag.create({
      data: {
        userId,
        partnerUserId,
        status: 'PENDING_APPROVAL',
      },
    });

    // Send notification to partner
    this.notificationClient.emit(NOTIFICATION_PATTERNS.NOTIFICATION_CREATE, {
      userId: partnerUserId,
      type: 'RELATIONSHIP_TAG_REQUEST',
      content: `wants to tag you as their partner`,
      senderId: userId,
      metadata: {
        tagId: tag.id,
      },
    });

    return {
      success: true,
      message: 'Relationship tag request sent successfully',
      tag: this.mapToDto(tag),
    };
  }

  async approveRelationshipTag(
    tagId: string,
    userId: string,
  ): Promise<RelationshipTagResponseDto> {
    const tag = await this.prisma.relationshipTag.findUnique({
      where: { id: tagId },
    });

    if (!tag) {
      throw new NotFoundException('Relationship tag not found');
    }

    // Verify user is the tagged partner
    if (tag.partnerUserId !== userId) {
      throw new ForbiddenException(
        'You can only approve tags where you are the partner',
      );
    }

    // Check if already responded
    if (tag.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(
        `Tag already ${tag.status === 'APPROVED' ? 'approved' : 'rejected'}`,
      );
    }

    // Delete any existing APPROVED tags for both users (MVP: only one active relationship)
    await this.prisma.relationshipTag.deleteMany({
      where: {
        OR: [
          { userId, status: 'APPROVED' },
          { partnerUserId: userId, status: 'APPROVED' },
          { userId: tag.userId, status: 'APPROVED' },
          { partnerUserId: tag.userId, status: 'APPROVED' },
        ],
        id: { not: tagId }, // Don't delete the current tag
      },
    });

    // Approve tag
    const updatedTag = await this.prisma.relationshipTag.update({
      where: { id: tagId },
      data: {
        status: 'APPROVED',
        respondedAt: new Date(),
      },
    });

    // Get initiator's relationship status to sync with partner
    const initiatorProfile = await this.prisma.profile.findUnique({
      where: { userId: tag.userId },
      select: { relationshipStatus: true },
    });

    if (!initiatorProfile) {
      throw new NotFoundException('Initiator profile not found');
    }

    // Sync both users to the initiator's relationship status
    await this.prisma.profile.update({
      where: { userId },
      data: {
        relationshipStatus: initiatorProfile.relationshipStatus,
      },
    });

    // Send notification to initiator
    this.notificationClient.emit(NOTIFICATION_PATTERNS.NOTIFICATION_CREATE, {
      userId: tag.userId,
      type: 'RELATIONSHIP_TAG_APPROVED',
      content: `accepted your relationship tag`,
      senderId: userId,
      metadata: {
        tagId: updatedTag.id,
      },
    });

    return {
      success: true,
      message: 'Relationship tag approved successfully',
      tag: this.mapToDto(updatedTag),
    };
  }

  async rejectRelationshipTag(
    tagId: string,
    userId: string,
  ): Promise<RelationshipTagResponseDto> {
    const tag = await this.prisma.relationshipTag.findUnique({
      where: { id: tagId },
    });

    if (!tag) {
      throw new NotFoundException('Relationship tag not found');
    }

    // Verify user is the tagged partner
    if (tag.partnerUserId !== userId) {
      throw new ForbiddenException(
        'You can only reject tags where you are the partner',
      );
    }

    // Check if already responded
    if (tag.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(
        `Tag already ${tag.status === 'APPROVED' ? 'approved' : 'rejected'}`,
      );
    }

    // Update to rejected
    const updatedTag = await this.prisma.relationshipTag.update({
      where: { id: tagId },
      data: {
        status: 'REJECTED',
        respondedAt: new Date(),
      },
    });

    // Send notification to initiator
    this.notificationClient.emit(NOTIFICATION_PATTERNS.NOTIFICATION_CREATE, {
      userId: tag.userId,
      type: 'RELATIONSHIP_TAG_REJECTED',
      content: `declined your relationship tag`,
      senderId: userId,
      metadata: {
        tagId: updatedTag.id,
      },
    });

    return {
      success: true,
      message: 'Relationship tag rejected successfully',
      tag: this.mapToDto(updatedTag),
    };
  }

  async deleteRelationshipTag(
    tagId: string,
    userId: string,
  ): Promise<RelationshipTagResponseDto> {
    const tag = await this.prisma.relationshipTag.findUnique({
      where: { id: tagId },
    });

    if (!tag) {
      throw new NotFoundException('Relationship tag not found');
    }

    // User can delete if they are either the initiator or the partner
    if (tag.userId !== userId && tag.partnerUserId !== userId) {
      throw new ForbiddenException(
        'You can only delete your own relationship tags',
      );
    }

    await this.prisma.relationshipTag.delete({
      where: { id: tagId },
    });

    // Notify the other person if tag was approved
    if (tag.status === 'APPROVED') {
      const otherUserId =
        tag.userId === userId ? tag.partnerUserId : tag.userId;
      this.notificationClient.emit(NOTIFICATION_PATTERNS.NOTIFICATION_CREATE, {
        userId: otherUserId,
        type: 'RELATIONSHIP_TAG_REMOVED',
        content: `removed the relationship tag`,
        senderId: userId,
      });
    }

    return {
      success: true,
      message: 'Relationship tag deleted successfully',
    };
  }

  async getPendingRelationshipTags(
    userId: string,
  ): Promise<RelationshipTagDto[]> {
    const tags = await this.prisma.relationshipTag.findMany({
      where: {
        partnerUserId: userId,
        status: 'PENDING_APPROVAL',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Enrich each tag with initiator info
    const enrichedTags = await Promise.all(
      tags.map(async tag => {
        const initiatorUser = await this.prisma.user.findUnique({
          where: { id: tag.userId },
          select: {
            id: true,
            nickname: true,
            email: true,
            slug: true,
            profile: {
              select: {
                profilePictureUrl: true,
              },
            },
          },
        });

        if (!initiatorUser) {
          return this.mapToDto(tag);
        }

        return {
          ...this.mapToDto(tag),
          partner: {
            id: initiatorUser.id,
            nickname: initiatorUser.nickname,
            email: initiatorUser.email,
            slug: initiatorUser.slug,
            profile: initiatorUser.profile
              ? {
                  profilePictureUrl:
                    initiatorUser.profile.profilePictureUrl ?? undefined,
                }
              : undefined,
          },
        };
      }),
    );

    return enrichedTags;
  }

  async getApprovedRelationshipTag(
    userId: string,
  ): Promise<RelationshipTagDto | null> {
    const tag = await this.prisma.relationshipTag.findFirst({
      where: {
        OR: [
          { userId, status: 'APPROVED' },
          { partnerUserId: userId, status: 'APPROVED' },
        ],
      },
    });

    if (!tag) return null;

    // Determine the partner ID (the other person in the relationship)
    const partnerUserId =
      tag.userId === userId ? tag.partnerUserId : tag.userId;

    // Get partner user info
    const partnerUser = await this.prisma.user.findUnique({
      where: { id: partnerUserId },
      select: {
        id: true,
        nickname: true,
        email: true,
        slug: true,
        profile: {
          select: {
            profilePictureUrl: true,
          },
        },
      },
    });

    if (!partnerUser) {
      return this.mapToDto(tag);
    }

    return {
      ...this.mapToDto(tag),
      partner: {
        id: partnerUser.id,
        nickname: partnerUser.nickname,
        email: partnerUser.email,
        slug: partnerUser.slug,
        profile: partnerUser.profile
          ? {
              profilePictureUrl:
                partnerUser.profile.profilePictureUrl ?? undefined,
            }
          : undefined,
      },
    };
  }

  async getMyPendingRelationshipTag(
    userId: string,
  ): Promise<RelationshipTagDto | null> {
    const tag = await this.prisma.relationshipTag.findFirst({
      where: {
        userId,
        status: 'PENDING_APPROVAL',
      },
    });

    if (!tag) return null;

    // Get partner user info
    const partnerUser = await this.prisma.user.findUnique({
      where: { id: tag.partnerUserId },
      select: {
        id: true,
        nickname: true,
        email: true,
        slug: true,
        profile: {
          select: {
            profilePictureUrl: true,
          },
        },
      },
    });

    if (!partnerUser) {
      return this.mapToDto(tag);
    }

    return {
      ...this.mapToDto(tag),
      partner: {
        id: partnerUser.id,
        nickname: partnerUser.nickname,
        email: partnerUser.email,
        slug: partnerUser.slug,
        profile: partnerUser.profile
          ? {
              profilePictureUrl:
                partnerUser.profile.profilePictureUrl ?? undefined,
            }
          : undefined,
      },
    };
  }

  private mapToDto(tag: {
    id: string;
    userId: string;
    partnerUserId: string;
    status: string;
    createdAt: Date;
    respondedAt: Date | null;
  }): RelationshipTagDto {
    return {
      id: tag.id,
      userId: tag.userId,
      partnerUserId: tag.partnerUserId,
      status: tag.status as RelationshipTagStatusDto,
      createdAt: tag.createdAt,
      respondedAt: tag.respondedAt ?? undefined,
    };
  }
}
