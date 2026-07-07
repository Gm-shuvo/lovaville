import {
  BulkMarkReadDto,
  CreateNotificationDto,
  GetNotificationByIdDto,
  GetUnreadCountDto,
  GetUserNotificationsDto,
  MarkAllReadDto,
  MarkNotificationReadDto,
  NotificationListResponseDto,
  NotificationPreferencesResponseDto,
  NotificationResponseDto,
  NotificationStatsResponseDto,
  NotificationType,
  UpdateNotificationPreferencesDto,
} from '@app/common';
import { SOCKET_PATTERNS } from '@app/microservices';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { lastValueFrom, timeout } from 'rxjs';
import { PrismaService } from '../database/prisma.service';
import { JsonValue } from '../generated/prisma/runtime/library';

interface WhereClause {
  userId: string;
  type?: NotificationType;
  isRead?: boolean;
}

// Socket notification payload interface
interface SocketNotificationPayload {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  sourceUserId?: string;
  sourceType?: string;
  sourceId?: string;
}

interface SocketDeliveryRequest {
  targetUserId: string;
  notification: SocketNotificationPayload;
  skipIfOffline?: boolean;
}

interface SocketServiceResponse {
  success: boolean;
  message?: string;
  data?: unknown;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject('SOCKET_SERVICE')
    private readonly socketClient: ClientProxy,
  ) {}

  // ============================================================================
  // SOCKET INTEGRATION METHODS
  // ============================================================================

  /**
   * Send notification via socket for real-time delivery
   */
  private async sendNotificationViaSocket(
    notification: NotificationResponseDto,
    skipIfOffline = true,
  ): Promise<boolean> {
    try {
      const socketPayload: SocketNotificationPayload = {
        id: notification.id,
        userId: notification.userId,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        data: notification.data,
        isRead: notification.isRead,
        readAt: notification.readAt,
        createdAt: notification.createdAt,
        updatedAt: notification.updatedAt,
        sourceUserId: notification.sourceUserId,
        sourceType: notification.sourceType,
        sourceId: notification.sourceId,
      };

      const deliveryRequest: SocketDeliveryRequest = {
        targetUserId: notification.userId,
        notification: socketPayload,
        skipIfOffline,
      };

      // Send to socket service with timeout
      const result = (await lastValueFrom(
        this.socketClient
          .send(SOCKET_PATTERNS.SOCKET_DELIVER_NOTIFICATION, deliveryRequest)
          .pipe(timeout(5000)), // 5 second timeout
      )) as SocketServiceResponse;

      if (result.success) {
        this.logger.debug(
          `📡 Successfully sent notification ${notification.id} via socket to user ${notification.userId}`,
        );
        return true;
      } else {
        this.logger.warn(
          `⚠️ Socket delivery failed for notification ${notification.id}: ${result.message ?? 'Unknown error'}`,
        );
        return false;
      }
    } catch (error) {
      this.logger.error(
        `❌ Failed to send notification ${notification.id} via socket:`,
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Update unread count via socket
   */
  private async updateUnreadCountViaSocket(
    userId: string,
    count: number,
  ): Promise<boolean> {
    try {
      const result = (await lastValueFrom(
        this.socketClient
          .send(SOCKET_PATTERNS.SOCKET_UPDATE_UNREAD_COUNT, { userId, count })
          .pipe(timeout(3000)), // 3 second timeout
      )) as SocketServiceResponse;

      if (result.success) {
        this.logger.debug(
          `📊 Successfully updated unread count via socket for user ${userId}: ${count}`,
        );
        return true;
      }
      return false;
    } catch (error) {
      this.logger.error(
        `❌ Failed to update unread count via socket for user ${userId}:`,
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Broadcast notification to all online users via socket
   */
  private async broadcastNotificationViaSocket(
    notification: NotificationResponseDto,
  ): Promise<boolean> {
    try {
      const socketPayload: SocketNotificationPayload = {
        id: notification.id,
        userId: notification.userId,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        data: notification.data,
        isRead: notification.isRead,
        readAt: notification.readAt,
        createdAt: notification.createdAt,
        updatedAt: notification.updatedAt,
        sourceUserId: notification.sourceUserId,
        sourceType: notification.sourceType,
        sourceId: notification.sourceId,
      };

      const result = (await lastValueFrom(
        this.socketClient
          .send(SOCKET_PATTERNS.SOCKET_BROADCAST_NOTIFICATION, socketPayload)
          .pipe(timeout(5000)),
      )) as SocketServiceResponse;

      if (result.success) {
        this.logger.log(
          `📢 Successfully broadcasted notification ${notification.id} via socket`,
        );
        return true;
      }
      return false;
    } catch (error) {
      this.logger.error(
        `❌ Failed to broadcast notification ${notification.id} via socket:`,
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  // ============================================================================
  // CORE CRUD OPERATIONS
  // ============================================================================

  async createNotification(
    dto: CreateNotificationDto,
  ): Promise<NotificationResponseDto> {
    try {
      // Validate enum type at service level as well
      if (!Object.values(NotificationType).includes(dto.type)) {
        throw new Error(`Invalid notification type: ${dto.type}`);
      }

      const notification = await this.prisma.notification.create({
        data: {
          userId: dto.userId,
          type: dto.type,
          title: dto.title,
          message: dto.message,
          data: dto.data ?? undefined,
          sourceUserId: dto.sourceUserId ?? undefined,
          sourceType: dto.sourceType ?? undefined,
          sourceId: dto.sourceId ?? undefined,
        },
      });

      this.logger.log(
        `✅ Created notification: ${notification.id} for user: ${dto.userId}`,
      );

      const responseDto = this.mapToResponseDto(notification);

      // Send real-time notification via socket (don't block on failure)
      this.sendNotificationViaSocket(responseDto, true).catch((error) => {
        this.logger.warn(
          `Failed to send real-time notification ${notification.id}:`,
          error instanceof Error ? error.message : String(error),
        );
      });

      // Update unread count via socket (don't block on failure)
      this.getUnreadCount({ userId: dto.userId })
        .then((countResult) => {
          this.updateUnreadCountViaSocket(dto.userId, countResult.count).catch(
            (error) => {
              this.logger.warn(
                `Failed to update unread count via socket for user ${dto.userId}:`,
                error instanceof Error ? error.message : String(error),
              );
            },
          );
        })
        .catch((error) => {
          this.logger.warn(
            `Failed to get unread count for socket update:`,
            error instanceof Error ? error.message : String(error),
          );
        });

      return responseDto;
    } catch (error) {
      this.logger.error(`❌ Failed to create notification:`, error);

      // Re-throw validation errors as-is
      if (
        error instanceof Error &&
        error.message.includes('Invalid notification type')
      ) {
        throw error;
      }
      if (
        error instanceof Error &&
        error.message.includes('Missing required fields')
      ) {
        throw error;
      }

      // Generic database error
      throw new Error('Failed to create notification');
    }
  }

  async getNotificationById(
    dto: GetNotificationByIdDto,
  ): Promise<NotificationResponseDto> {
    try {
      const notification = await this.prisma.notification.findUnique({
        where: { id: dto.notificationId },
      });

      if (!notification) {
        throw new Error('Notification not found');
      }

      return this.mapToResponseDto(notification);
    } catch (error) {
      this.logger.error(
        `❌ Failed to get notification ${dto.notificationId}:`,
        error,
      );
      throw error;
    }
  }

  async deleteNotification(
    notificationId: string,
  ): Promise<{ message: string }> {
    try {
      await this.prisma.notification.delete({
        where: { id: notificationId },
      });

      this.logger.log(`🗑️ Deleted notification: ${notificationId}`);
      return { message: 'Notification deleted successfully' };
    } catch (error) {
      this.logger.error(
        `❌ Failed to delete notification ${notificationId}:`,
        error,
      );
      throw new Error('Failed to delete notification');
    }
  }

  // ============================================================================
  // USER NOTIFICATIONS
  // ============================================================================

  async getUserNotifications(
    dto: GetUserNotificationsDto,
  ): Promise<NotificationListResponseDto> {
    try {
      const whereClause: WhereClause = { userId: dto.userId };

      // Apply filters
      if (dto.type) {
        whereClause.type = dto.type;
      }

      if (dto.unreadOnly) {
        whereClause.isRead = false;
      } else if (dto.readOnly) {
        whereClause.isRead = true;
      }

      const limit = dto.limit ?? 20;
      const offset = dto.offset ?? 0;

      // Get total count and notifications
      const [total, notifications] = await Promise.all([
        this.prisma.notification.count({ where: whereClause }),
        this.prisma.notification.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: limit,
        }),
      ]);

      // Get unread count
      const unreadCount = await this.prisma.notification.count({
        where: { userId: dto.userId, isRead: false },
      });

      const hasMore = offset + limit < total;

      this.logger.debug(
        `📋 Retrieved ${notifications.length} notifications for user ${dto.userId}`,
      );

      return {
        notifications: notifications.map((notification) =>
          this.mapToResponseDto(notification),
        ),
        total,
        unreadCount,
        hasMore,
      };
    } catch (error) {
      this.logger.error(
        `❌ Failed to get notifications for user ${dto.userId}:`,
        error,
      );
      throw new Error('Failed to retrieve notifications');
    }
  }

  async getUnreadCount(dto: GetUnreadCountDto): Promise<{ count: number }> {
    try {
      const count = await this.prisma.notification.count({
        where: { userId: dto.userId, isRead: false },
      });

      return { count };
    } catch (error) {
      this.logger.error(
        `❌ Failed to get unread count for user ${dto.userId}:`,
        error,
      );
      throw new Error('Failed to get unread count');
    }
  }

  // ============================================================================
  // READ STATUS MANAGEMENT
  // ============================================================================

  async markNotificationRead(
    dto: MarkNotificationReadDto,
  ): Promise<NotificationResponseDto> {
    try {
      const notification = await this.prisma.notification.update({
        where: { id: dto.notificationId },
        data: {
          isRead: dto.isRead ?? true,
          readAt: dto.isRead !== false ? new Date() : null,
        },
      });

      this.logger.log(
        `📖 Marked notification ${dto.notificationId} as ${notification.isRead ? 'read' : 'unread'}`,
      );

      return this.mapToResponseDto(notification);
    } catch (error) {
      this.logger.error(
        `❌ Failed to mark notification ${dto.notificationId}:`,
        error,
      );
      throw new Error('Failed to update notification read status');
    }
  }

  async bulkMarkRead(
    dto: BulkMarkReadDto,
  ): Promise<{ count: number; message: string }> {
    try {
      const result = await this.prisma.notification.updateMany({
        where: { id: { in: dto.notificationIds } },
        data: {
          isRead: dto.isRead ?? true,
          readAt: dto.isRead !== false ? new Date() : null,
        },
      });

      this.logger.log(
        `📚 Bulk marked ${result.count} notifications as ${dto.isRead !== false ? 'read' : 'unread'}`,
      );

      return {
        count: result.count,
        message: `Successfully updated ${result.count} notifications`,
      };
    } catch (error) {
      this.logger.error(`❌ Failed to bulk mark notifications:`, error);
      throw new Error('Failed to bulk update notifications');
    }
  }

  async markAllRead(
    dto: MarkAllReadDto,
  ): Promise<{ count: number; message: string }> {
    try {
      const result = await this.prisma.notification.updateMany({
        where: { userId: dto.userId, isRead: false },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });

      this.logger.log(
        `📚 Marked all ${result.count} notifications as read for user ${dto.userId}`,
      );

      return {
        count: result.count,
        message: `Successfully marked ${result.count} notifications as read`,
      };
    } catch (error) {
      this.logger.error(
        `❌ Failed to mark all notifications as read for user ${dto.userId}:`,
        error,
      );
      throw new Error('Failed to mark all notifications as read');
    }
  }

  // ============================================================================
  // BULK OPERATIONS
  // ============================================================================

  async bulkDeleteNotifications(
    notificationIds: string[],
  ): Promise<{ count: number; message: string }> {
    try {
      const result = await this.prisma.notification.deleteMany({
        where: { id: { in: notificationIds } },
      });

      this.logger.log(`🗑️ Bulk deleted ${result.count} notifications`);

      return {
        count: result.count,
        message: `Successfully deleted ${result.count} notifications`,
      };
    } catch (error) {
      this.logger.error(`❌ Failed to bulk delete notifications:`, error);
      throw new Error('Failed to bulk delete notifications');
    }
  }

  // ============================================================================
  // ANALYTICS & STATS
  // ============================================================================

  async getNotificationStats(
    userId: string,
  ): Promise<NotificationStatsResponseDto> {
    try {
      const [totalNotifications, unreadCount, notificationsByType] =
        await Promise.all([
          this.prisma.notification.count({ where: { userId } }),
          this.prisma.notification.count({ where: { userId, isRead: false } }),
          this.prisma.notification.groupBy({
            by: ['type'],
            where: { userId },
            _count: { type: true },
          }),
        ]);

      const readCount = totalNotifications - unreadCount;

      const notificationsByTypeMap = notificationsByType.reduce(
        (acc, item) => {
          acc[item.type] = item._count.type;
          return acc;
        },
        {} as Record<string, number>,
      );

      return {
        totalNotifications,
        unreadCount,
        readCount,
        notificationsByType: notificationsByTypeMap,
      };
    } catch (error) {
      this.logger.error(
        `❌ Failed to get notification stats for user ${userId}:`,
        error,
      );
      throw new Error('Failed to get notification statistics');
    }
  }

  async cleanupOldNotifications(
    daysOld = 90,
  ): Promise<{ count: number; message: string }> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      const result = await this.prisma.notification.deleteMany({
        where: {
          createdAt: { lt: cutoffDate },
          isRead: true, // Only delete read notifications
        },
      });

      this.logger.log(
        `🧹 Cleaned up ${result.count} old notifications (older than ${daysOld} days)`,
      );

      return {
        count: result.count,
        message: `Successfully cleaned up ${result.count} old notifications`,
      };
    } catch (error) {
      this.logger.error(`❌ Failed to cleanup old notifications:`, error);
      throw new Error('Failed to cleanup old notifications');
    }
  }

  // ============================================================================
  // BATCH OPERATIONS FOR SOCKET INTEGRATION
  // ============================================================================

  async batchCreateNotifications(
    notifications: CreateNotificationDto[],
  ): Promise<NotificationResponseDto[]> {
    try {
      const result = await this.prisma.notification.createMany({
        data: notifications.map((dto) => ({
          userId: dto.userId,
          type: dto.type,
          title: dto.title,
          message: dto.message,
          data: dto.data,
          sourceUserId: dto.sourceUserId,
          sourceType: dto.sourceType,
          sourceId: dto.sourceId,
        })),
      });

      this.logger.log(`📦 Batch created ${result.count} notifications`);

      // Get the created notifications to return
      const createdNotifications = await this.prisma.notification.findMany({
        where: {
          userId: { in: notifications.map((n) => n.userId) },
          createdAt: { gte: new Date(Date.now() - 1000) }, // Within last second
        },
        orderBy: { createdAt: 'desc' },
        take: result.count,
      });

      return createdNotifications.map((notification) =>
        this.mapToResponseDto(notification),
      );
    } catch (error) {
      this.logger.error(`❌ Failed to batch create notifications:`, error);
      throw new Error('Failed to batch create notifications');
    }
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  private mapToResponseDto(notification: {
    id: string;
    userId: string;
    type: string;
    title: string;
    message: string;
    data: JsonValue;
    isRead: boolean;
    readAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    sourceUserId: string | null;
    sourceType: string | null;
    sourceId: string | null;
  }): NotificationResponseDto {
    // Validate notification type
    if (
      !Object.values(NotificationType).includes(
        notification.type as NotificationType,
      )
    ) {
      this.logger.warn(`Invalid notification type: ${notification.type}`);
      throw new Error(`Invalid notification type: ${notification.type}`);
    }

    // Safely handle JSON data
    let parsedData: Record<string, unknown> | undefined;
    if (notification.data) {
      try {
        parsedData =
          typeof notification.data === 'object'
            ? (notification.data as Record<string, unknown>)
            : (JSON.parse(notification.data as string) as Record<
                string,
                unknown
              >);
      } catch (error) {
        this.logger.warn(
          `Failed to parse notification data for ${notification.id}:`,
          error,
        );
        parsedData = undefined;
      }
    }

    return {
      id: notification.id,
      userId: notification.userId,
      type: notification.type as NotificationType,
      title: notification.title,
      message: notification.message,
      data: parsedData,
      isRead: notification.isRead,
      readAt: notification.readAt ?? undefined,
      createdAt: notification.createdAt,
      updatedAt: notification.updatedAt,
      sourceUserId: notification.sourceUserId ?? undefined,
      sourceType: notification.sourceType ?? undefined,
      sourceId: notification.sourceId ?? undefined,
    };
  }

  // ============================================================================
  // NOTIFICATION PREFERENCES
  // ============================================================================

  async getUserNotificationPreferences(
    userId: string,
  ): Promise<NotificationPreferencesResponseDto[]> {
    try {
      // Get existing preferences
      const preferences = await this.prisma.notificationPreference.findMany({
        where: { userId },
        orderBy: { type: 'asc' },
      });

      // If no preferences exist, create default ones for all notification types
      if (preferences.length === 0) {
        const notificationTypes = Object.values(NotificationType);
        const defaultPreferences = notificationTypes.map((type) => ({
          userId,
          type,
          emailEnabled: true,
          pushEnabled: true,
          socketEnabled: true,
        }));

        await this.prisma.notificationPreference.createMany({
          data: defaultPreferences,
        });

        // Fetch the newly created preferences and map them properly
        const newPreferences =
          await this.prisma.notificationPreference.findMany({
            where: { userId },
            orderBy: { type: 'asc' },
          });

        return newPreferences.map((pref) => ({
          id: pref.id,
          userId: pref.userId,
          type: pref.type as NotificationType,
          emailEnabled: pref.emailEnabled,
          pushEnabled: pref.pushEnabled,
          socketEnabled: pref.socketEnabled,
          createdAt: pref.createdAt,
          updatedAt: pref.updatedAt,
        }));
      }

      // Map existing preferences to response DTO
      return preferences.map((pref) => ({
        id: pref.id,
        userId: pref.userId,
        type: pref.type as NotificationType,
        emailEnabled: pref.emailEnabled,
        pushEnabled: pref.pushEnabled,
        socketEnabled: pref.socketEnabled,
        createdAt: pref.createdAt,
        updatedAt: pref.updatedAt,
      }));
    } catch (error) {
      this.logger.error(
        `❌ Failed to get notification preferences for user ${userId}:`,
        error,
      );
      throw new Error('Failed to get notification preferences');
    }
  }

  async updateNotificationPreferences(
    dto: UpdateNotificationPreferencesDto,
  ): Promise<NotificationPreferencesResponseDto[]> {
    try {
      // Update preferences using upsert for each preference
      const updatePromises = dto.preferences.map((preference) =>
        this.prisma.notificationPreference.upsert({
          where: {
            userId_type: {
              userId: dto.userId,
              type: preference.type,
            },
          },
          create: {
            userId: dto.userId,
            type: preference.type,
            emailEnabled: preference.emailEnabled ?? true,
            pushEnabled: preference.pushEnabled ?? true,
            socketEnabled: preference.socketEnabled ?? true,
          },
          update: {
            emailEnabled: preference.emailEnabled,
            pushEnabled: preference.pushEnabled,
            socketEnabled: preference.socketEnabled,
          },
        }),
      );

      await Promise.all(updatePromises);

      this.logger.log(
        `⚙️ Updated ${dto.preferences.length} notification preferences for user ${dto.userId}`,
      );

      // Return all preferences for the user (this will handle the mapping properly)
      return await this.getUserNotificationPreferences(dto.userId);
    } catch (error) {
      this.logger.error(
        `❌ Failed to update notification preferences for user ${dto.userId}:`,
        error,
      );
      throw new Error('Failed to update notification preferences');
    }
  }
}
