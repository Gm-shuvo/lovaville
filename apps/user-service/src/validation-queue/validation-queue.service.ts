import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { WherebyService } from '../whereby/whereby.service';
import {
  AdminAvailability,
  ValidationQueue,
  ValidationQueueStatus,
} from '../generated/prisma';
import { ValidationQueueResponseDto } from '@app/common/dto';
import { VALIDATION_QUEUE_CONFIG } from './validation-queue.constants';

@Injectable()
export class ValidationQueueService {
  private readonly logger = new Logger(ValidationQueueService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly wherebyService: WherebyService,
  ) {}

  async requestValidation(
    userId: string,
  ): Promise<ValidationQueueResponseDto> {
    this.logger.log(`User ${userId} requesting validation`);

    const existing = await this.prisma.validationQueue.findUnique({
      where: { userId },
    });

    if (
      existing &&
      (existing.status === ValidationQueueStatus.WAITING ||
        existing.status === ValidationQueueStatus.IN_PROGRESS)
    ) {
      this.logger.log(`User ${userId} already in queue`);
      return this.formatQueueResponse(existing);
    }

    if (existing) {
      await this.prisma.validationQueue.delete({ where: { userId } });
    }

    const meeting = await this.wherebyService.createValidationMeeting(userId);

    const queueEntry = await this.prisma.validationQueue.create({
      data: {
        userId,
        status: ValidationQueueStatus.WAITING,
        wherebyMeetingId: meeting.meetingId,
        wherebyRoomUrl: meeting.roomUrl,
        wherebyHostUrl: meeting.hostRoomUrl,
      },
    });

    this.logger.log(
      `User ${userId} added to validation queue: ${queueEntry.id}`,
    );

    return this.formatQueueResponse(queueEntry);
  }

  async getQueueStatus(userId: string): Promise<ValidationQueueResponseDto> {
    const queueEntry = await this.prisma.validationQueue.findUnique({
      where: { userId },
    });

    if (!queueEntry) {
      throw new NotFoundException('User not in validation queue');
    }

    return this.formatQueueResponse(queueEntry);
  }

  async getWaitingQueue(): Promise<ValidationQueueResponseDto[]> {
    const queue = await this.prisma.validationQueue.findMany({
      where: {
        status: {
          in: [ValidationQueueStatus.WAITING, ValidationQueueStatus.IN_PROGRESS],
        },
      },
      orderBy: [{ status: 'asc' }, { requestedAt: 'asc' }],
    });

    return Promise.all(queue.map((entry) => this.formatQueueResponse(entry)));
  }

  async startValidation(
    queueId: string,
    adminId: string,
  ): Promise<ValidationQueueResponseDto> {
    this.logger.log(`Admin ${adminId} starting validation for ${queueId}`);

    const queueEntry = await this.prisma.validationQueue.findUnique({
      where: { id: queueId },
    });

    if (!queueEntry) {
      throw new NotFoundException('Queue entry not found');
    }

    if (queueEntry.status !== ValidationQueueStatus.WAITING) {
      throw new BadRequestException('User is not waiting for validation');
    }

    const updated = await this.prisma.validationQueue.update({
      where: { id: queueId },
      data: {
        status: ValidationQueueStatus.IN_PROGRESS,
        startedAt: new Date(),
        adminId,
      },
    });

    this.logger.log(`Validation started for user ${updated.userId}`);

    return this.formatQueueResponse(updated);
  }

  async completeValidation(
    queueId: string,
    adminId: string,
    approved: boolean,
    adminNotes?: string,
  ): Promise<ValidationQueueResponseDto> {
    this.logger.log(
      `Admin ${adminId} completing validation for ${queueId}: ${approved ? 'APPROVED' : 'REJECTED'}`,
    );

    const queueEntry = await this.prisma.validationQueue.findUnique({
      where: { id: queueId },
    });

    if (!queueEntry) {
      throw new NotFoundException('Queue entry not found');
    }

    if (queueEntry.status !== ValidationQueueStatus.IN_PROGRESS) {
      throw new BadRequestException('Validation is not in progress');
    }

    const updated = await this.prisma.validationQueue.update({
      where: { id: queueId },
      data: {
        status: ValidationQueueStatus.COMPLETED,
        completedAt: new Date(),
        adminNotes,
      },
    });

    await this.updateUserStatus(queueEntry.userId, approved);
    await this.cleanupWherebyMeeting(queueEntry.wherebyMeetingId);

    return this.formatQueueResponse(updated);
  }

  async cancelValidation(userId: string): Promise<void> {
    this.logger.log(`User ${userId} cancelling validation request`);

    const queueEntry = await this.prisma.validationQueue.findUnique({
      where: { userId },
    });

    if (!queueEntry) {
      throw new NotFoundException('User not in validation queue');
    }

    if (queueEntry.status === ValidationQueueStatus.COMPLETED) {
      throw new BadRequestException('Validation already completed');
    }

    await this.prisma.validationQueue.update({
      where: { userId },
      data: {
        status: ValidationQueueStatus.CANCELLED,
        completedAt: new Date(),
      },
    });

    await this.cleanupWherebyMeeting(queueEntry.wherebyMeetingId);
    this.logger.log(`Validation request cancelled for user ${userId}`);
  }

  async setAdminAvailability(
    adminId: string,
    isAvailable: boolean,
  ): Promise<AdminAvailability> {
    this.logger.log(
      `Setting admin ${adminId} availability to ${isAvailable}`,
    );

    return await this.prisma.adminAvailability.upsert({
      where: { adminId },
      update: { isAvailable },
      create: { adminId, isAvailable },
    });
  }

  async isAdminAvailable(adminId: string): Promise<boolean> {
    if (adminId === 'default') {
      const anyAvailable = await this.prisma.adminAvailability.findFirst({
        where: { isAvailable: true },
      });
      return !!anyAvailable;
    }

    const availability = await this.prisma.adminAvailability.findUnique({
      where: { adminId },
    });

    return availability?.isAvailable ?? false;
  }

  async getAdminAvailability(
    adminId: string,
  ): Promise<AdminAvailability | null> {
    return await this.prisma.adminAvailability.findUnique({
      where: { adminId },
    });
  }

  async getQueueStats() {
    const [waiting, inProgress, completedToday] = await Promise.all([
      this.prisma.validationQueue.count({
        where: { status: ValidationQueueStatus.WAITING },
      }),
      this.prisma.validationQueue.count({
        where: { status: ValidationQueueStatus.IN_PROGRESS },
      }),
      this.prisma.validationQueue.count({
        where: {
          status: ValidationQueueStatus.COMPLETED,
          completedAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
    ]);

    return {
      waiting,
      inProgress,
      completedToday,
      estimatedWaitTime:
        waiting * VALIDATION_QUEUE_CONFIG.ESTIMATED_TIME_PER_VALIDATION,
    };
  }

  private async formatQueueResponse(
    entry: ValidationQueue,
  ): Promise<ValidationQueueResponseDto> {
    const position =
      entry.status === ValidationQueueStatus.WAITING
        ? await this.getQueuePosition(entry.userId)
        : undefined;

    const estimatedWaitTime = position
      ? position * VALIDATION_QUEUE_CONFIG.QUEUE_POSITION_TIME_FACTOR
      : undefined;

    const user = await this.prisma.user.findUnique({
      where: { id: entry.userId },
      select: {
        fullName: true,
        nickname: true,
        slug: true,
        profile: {
          select: {
            profilePictureUrl: true,
          },
        },
      },
    });

    return {
      id: entry.id,
      userId: entry.userId,
      status: entry.status as any,
      position,
      estimatedWaitTime,
      wherebyRoomUrl: entry.wherebyRoomUrl ?? undefined,
      wherebyHostUrl: entry.wherebyHostUrl ?? undefined,
      requestedAt: entry.requestedAt,
      startedAt: entry.startedAt ?? undefined,
      completedAt: entry.completedAt ?? undefined,
      user: user
        ? {
            fullName: user.fullName,
            nickname: user.nickname,
            slug: user.slug,
            profilePictureUrl: user.profile?.profilePictureUrl ?? undefined,
          }
        : undefined,
    };
  }

  private async getQueuePosition(userId: string): Promise<number> {
    const userEntry = await this.prisma.validationQueue.findUnique({
      where: { userId },
    });

    if (!userEntry) {
      return 0;
    }

    const position = await this.prisma.validationQueue.count({
      where: {
        status: ValidationQueueStatus.WAITING,
        requestedAt: {
          lt: userEntry.requestedAt,
        },
      },
    });

    return position + 1;
  }

  private async updateUserStatus(
    userId: string,
    approved: boolean,
  ): Promise<void> {
    if (approved) {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          status: 'ACTIVE',
          isActive: true,
          identityVerified: true,
          identityVerifiedAt: new Date(),
          identityVerificationMethod: 'video_call',
        },
      });
      this.logger.log(`User ${userId} approved, activated, and identity verified`);
    } else {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          status: 'BLOCKED',
          isActive: false,
          isBlocked: true,
        },
      });
      this.logger.log(`User ${userId} rejected and blocked`);
    }
  }

  private async cleanupWherebyMeeting(
    meetingId: string | null,
  ): Promise<void> {
    if (!meetingId) {
      return;
    }

    try {
      await this.wherebyService.deleteMeeting(meetingId);
    } catch (error) {
      this.logger.warn(`Failed to delete Whereby meeting ${meetingId}: ${error}`);
    }
  }
}
