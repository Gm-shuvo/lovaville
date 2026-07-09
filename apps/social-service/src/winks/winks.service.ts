import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  MicroserviceClient,
  NotificationType,
  SendWinkDto,
  UserResponseDto,
  WinkCheckResponseDto,
  WinkResponseDto,
  WinksListResponseDto,
} from '@app/common';
import {
  MICROSERVICE_TOKENS,
  NOTIFICATION_PATTERNS,
  USER_PATTERNS,
} from '@app/microservices';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../database/prisma.service';
import { Wink } from '../generated/prisma';

interface UserServiceResponse {
  data?: {
    nickname?: string;
    profile?: {
      profilePictureUrl?: string;
    };
  };
}

interface CreateNotificationDto {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  sourceUserId?: string;
  sourceType?: string;
  sourceId?: string;
}

@Injectable()
export class WinksService {
  private readonly logger = new Logger(WinksService.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.NOTIFICATION_SERVICE)
    private readonly notificationService: ClientProxy,
  ) {}

  async sendWink(
    fromUserId: string,
    sendWinkDto: SendWinkDto,
  ): Promise<WinkResponseDto> {
    const { toUserId } = sendWinkDto;

    if (fromUserId === toUserId) {
      throw new BadRequestException('You cannot wink at yourself');
    }

    const existingWink = await this.prisma.wink.findUnique({
      where: {
        fromUserId_toUserId: {
          fromUserId,
          toUserId,
        },
      },
    });

    if (existingWink) {
      throw new BadRequestException(
        'You have already sent a wink to this user',
      );
    }

    const relationship = await this.prisma.userRelationship.findFirst({
      where: {
        OR: [
          { fromUserId: toUserId, toUserId: fromUserId, type: 'BLOCK' },
          { fromUserId, toUserId, type: 'BLOCK' },
        ],
        status: 'ACCEPTED',
      },
    });

    if (relationship) {
      throw new BadRequestException('Cannot send wink to this user');
    }

    const wink = await this.prisma.wink.create({
      data: {
        fromUserId,
        toUserId,
      },
    });

    // Send notification to the recipient
    const senderInfo = await this.getUserInfo(fromUserId);
    if (senderInfo) {
      await this.sendNotification({
        userId: toUserId,
        type: NotificationType.WINK_RECEIVED,
        title: 'New Wink',
        message: `${senderInfo.name} sent you a wink!`,
        data: {
          senderId: fromUserId,
          senderName: senderInfo.name,
          senderSlug: senderInfo.slug,
          winkId: wink.id,
        },
        sourceUserId: fromUserId,
        sourceType: 'wink',
        sourceId: wink.id,
      });
    }

    return this.mapWinkToDto(wink);
  }

  async deleteWink(winkId: string, userId: string): Promise<void> {
    const wink = await this.prisma.wink.findUnique({
      where: { id: winkId },
    });

    if (!wink) {
      throw new NotFoundException('Wink not found');
    }

    if (wink.fromUserId !== userId && wink.toUserId !== userId) {
      throw new BadRequestException('You can only delete your own winks');
    }

    await this.prisma.wink.delete({
      where: { id: winkId },
    });
  }

  async getReceivedWinks(userId: string): Promise<WinksListResponseDto> {
    const winks = await this.prisma.wink.findMany({
      where: { toUserId: userId },
      orderBy: { createdAt: 'desc' },
    });

    const unreadCount = winks.filter((w) => !w.isRead).length;

    const enrichedWinks = await Promise.all(
      winks.map((wink) => this.enrichWinkWithUserInfo(wink, 'from')),
    );

    return {
      winks: enrichedWinks,
      total: winks.length,
      unreadCount,
    };
  }

  async getSentWinks(userId: string): Promise<WinksListResponseDto> {
    const winks = await this.prisma.wink.findMany({
      where: { fromUserId: userId },
      orderBy: { createdAt: 'desc' },
    });

    const enrichedWinks = await Promise.all(
      winks.map((wink) => this.enrichWinkWithUserInfo(wink, 'to')),
    );

    return {
      winks: enrichedWinks,
      total: winks.length,
      unreadCount: 0,
    };
  }

  async markAsRead(winkId: string, userId: string): Promise<WinkResponseDto> {
    const wink = await this.prisma.wink.findUnique({
      where: { id: winkId },
    });

    if (!wink) {
      throw new NotFoundException('Wink not found');
    }

    if (wink.toUserId !== userId) {
      throw new BadRequestException('You can only mark your own winks as read');
    }

    const updatedWink = await this.prisma.wink.update({
      where: { id: winkId },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return this.mapWinkToDto(updatedWink);
  }

  async checkWinkExists(
    fromUserId: string,
    toUserId: string,
  ): Promise<WinkCheckResponseDto> {
    const wink = await this.prisma.wink.findUnique({
      where: {
        fromUserId_toUserId: {
          fromUserId,
          toUserId,
        },
      },
    });

    if (!wink) {
      return { exists: false };
    }

    return {
      exists: true,
      wink: this.mapWinkToDto(wink),
    };
  }

  private async enrichWinkWithUserInfo(
    wink: Wink,
    userType: 'from' | 'to',
  ): Promise<WinkResponseDto> {
    const targetUserId = userType === 'from' ? wink.fromUserId : wink.toUserId;

    try {
      const userResponse = await firstValueFrom<UserServiceResponse>(
        this.userService.send({ cmd: 'user_find_by_id' }, targetUserId),
      );

      const userData = userResponse?.data;
      return {
        ...this.mapWinkToDto(wink),
        ...(userType === 'from'
          ? {
              fromUserNickname: userData?.nickname ?? 'Anonymous',
              fromUserProfilePictureUrl:
                userData?.profile?.profilePictureUrl ?? undefined,
            }
          : {
              toUserNickname: userData?.nickname ?? 'Anonymous',
              toUserProfilePictureUrl:
                userData?.profile?.profilePictureUrl ?? undefined,
            }),
      };
    } catch (error) {
      console.error(`Failed to fetch user info for ${targetUserId}:`, error);
      return this.mapWinkToDto(wink);
    }
  }

  /**
   * Send a notification via the notification service
   */
  private async sendNotification(
    notificationDto: CreateNotificationDto,
  ): Promise<void> {
    try {
      await this.microserviceClient.sendAndUnwrap(
        this.notificationService,
        NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
        notificationDto,
        { operation: 'send wink notification' },
      );

      this.logger.log(
        `📬 Sent ${notificationDto.type} notification to user ${notificationDto.userId} from ${notificationDto.sourceUserId}`,
      );
    } catch (error) {
      this.logger.error(
        `❌ Failed to send notification ${notificationDto.type}:`,
        error instanceof Error ? error.message : String(error),
      );
      // Don't throw error - notifications shouldn't block the main operation
    }
  }

  /**
   * Get user information for notification personalization
   */
  private async getUserInfo(
    userId: string,
  ): Promise<{ name: string; slug: string } | null> {
    try {
      const userResponse =
        await this.microserviceClient.sendAndUnwrap<UserResponseDto>(
          this.userService,
          USER_PATTERNS.USER_FIND_BY_ID,
          userId,
          { operation: 'get user for wink notification' },
        );

      // Use nickname for display
      const displayName =
        userResponse.nickname ?? userResponse.email?.split('@')[0] ?? 'Unknown';

      return {
        name: displayName,
        slug: userResponse.slug,
      };
    } catch (error) {
      this.logger.error(`Failed to get user info for ${userId}:`, error);
      return null;
    }
  }

  private mapWinkToDto(wink: Wink): WinkResponseDto {
    return {
      id: wink.id,
      fromUserId: wink.fromUserId,
      toUserId: wink.toUserId,
      isRead: wink.isRead,
      readAt: wink.readAt ?? undefined,
      createdAt: wink.createdAt,
    };
  }
}
