import {
  BulkMarkReadDto,
  CreateNotificationDto,
  GetNotificationByIdDto,
  GetNotificationPreferencesDto,
  GetUnreadCountDto,
  GetUserNotificationsDto,
  MarkAllReadDto,
  MarkNotificationReadDto,
  NotificationListResponseDto,
  NotificationPreferencesResponseDto,
  NotificationResponseDto,
  NotificationStatsResponseDto,
  UpdateNotificationPreferencesDto,
} from '@app/common';
import { NOTIFICATION_PATTERNS } from '@app/microservices';
import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { NotificationService } from './notification.service';

/**
 * Notification Controller for Notification Microservice
 *
 * This controller handles all notification-related message patterns.
 * Global exception filter and response interceptor ensure consistent
 * response format across all endpoints.
 *
 * All responses will be automatically wrapped in BaseResponseDto format:
 * {
 *   success: boolean,
 *   data: T,
 *   message?: string,
 *   error?: string
 * }
 */
@Controller()
export class NotificationController {
  private readonly logger = new Logger(NotificationController.name);

  constructor(private readonly notificationService: NotificationService) {}

  // ============================================================================
  // CORE CRUD OPERATIONS
  // ============================================================================

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_CREATE)
  async createNotification(
    @Payload() dto: CreateNotificationDto,
  ): Promise<NotificationResponseDto> {
    this.logger.log(`📬 Creating notification for user: ${dto.userId}`);
    return await this.notificationService.createNotification(dto);
  }

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_GET_BY_ID)
  async getNotificationById(
    @Payload() dto: GetNotificationByIdDto,
  ): Promise<NotificationResponseDto> {
    this.logger.log(`🔍 Getting notification: ${dto.notificationId}`);
    return await this.notificationService.getNotificationById(dto);
  }

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_DELETE)
  async deleteNotification(
    @Payload() notificationId: string,
  ): Promise<{ message: string }> {
    this.logger.log(`🗑️ Deleting notification: ${notificationId}`);
    return await this.notificationService.deleteNotification(notificationId);
  }

  // ============================================================================
  // USER NOTIFICATIONS
  // ============================================================================

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_GET_USER_NOTIFICATIONS)
  async getUserNotifications(
    @Payload() dto: GetUserNotificationsDto,
  ): Promise<NotificationListResponseDto> {
    this.logger.log(`📋 Getting notifications for user: ${dto.userId}`);
    return await this.notificationService.getUserNotifications(dto);
  }

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_GET_UNREAD_COUNT)
  async getUnreadCount(
    @Payload() dto: GetUnreadCountDto,
  ): Promise<{ count: number }> {
    this.logger.log(`🔢 Getting unread count for user: ${dto.userId}`);
    return await this.notificationService.getUnreadCount(dto);
  }

  // ============================================================================
  // READ STATUS MANAGEMENT
  // ============================================================================

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_MARK_READ)
  async markNotificationRead(
    @Payload() dto: MarkNotificationReadDto,
  ): Promise<NotificationResponseDto> {
    this.logger.log(`📖 Marking notification ${dto.notificationId} as read`);
    return await this.notificationService.markNotificationRead(dto);
  }

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_MARK_UNREAD)
  async markNotificationUnread(
    @Payload() dto: MarkNotificationReadDto,
  ): Promise<NotificationResponseDto> {
    this.logger.log(`📗 Marking notification ${dto.notificationId} as unread`);
    return await this.notificationService.markNotificationRead({
      ...dto,
      isRead: false,
    });
  }

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_MARK_ALL_READ)
  async markAllRead(
    @Payload() dto: MarkAllReadDto,
  ): Promise<{ count: number; message: string }> {
    this.logger.log(
      `📚 Marking all notifications as read for user: ${dto.userId}`,
    );
    return await this.notificationService.markAllRead(dto);
  }

  // ============================================================================
  // BULK OPERATIONS
  // ============================================================================

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_BULK_DELETE)
  async bulkDeleteNotifications(
    @Payload() notificationIds: string[],
  ): Promise<{ count: number; message: string }> {
    this.logger.log(`🗑️ Bulk deleting ${notificationIds.length} notifications`);
    return await this.notificationService.bulkDeleteNotifications(
      notificationIds,
    );
  }

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_BULK_MARK_READ)
  async bulkMarkRead(
    @Payload() dto: BulkMarkReadDto,
  ): Promise<{ count: number; message: string }> {
    this.logger.log(
      `📚 Bulk marking ${dto.notificationIds.length} notifications as read`,
    );
    return await this.notificationService.bulkMarkRead(dto);
  }

  // ============================================================================
  // DELIVERY & SOCKET INTEGRATION
  // ============================================================================

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_BATCH_CREATE)
  async batchCreateNotifications(
    @Payload() notifications: CreateNotificationDto[],
  ): Promise<NotificationResponseDto[]> {
    this.logger.log(`📦 Batch creating ${notifications.length} notifications`);
    return await this.notificationService.batchCreateNotifications(
      notifications,
    );
  }

  // Note: NOTIFICATION_SEND_REAL_TIME will be implemented in Phase 5 (Socket Integration)

  // ============================================================================
  // ANALYTICS & STATS
  // ============================================================================

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_GET_STATS)
  async getNotificationStats(
    @Payload() userId: string,
  ): Promise<NotificationStatsResponseDto> {
    this.logger.log(`📊 Getting notification stats for user: ${userId}`);
    return await this.notificationService.getNotificationStats(userId);
  }

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_CLEANUP_OLD)
  async cleanupOldNotifications(
    @Payload() daysOld: number = 90,
  ): Promise<{ count: number; message: string }> {
    this.logger.log(`🧹 Cleaning up notifications older than ${daysOld} days`);
    return await this.notificationService.cleanupOldNotifications(daysOld);
  }

  // ============================================================================
  // NOTIFICATION PREFERENCES
  // ============================================================================

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_GET_USER_PREFERENCES)
  async getUserNotificationPreferences(
    @Payload() dto: GetNotificationPreferencesDto,
  ): Promise<NotificationPreferencesResponseDto[]> {
    this.logger.log(
      `⚙️ Getting notification preferences for user: ${dto.userId}`,
    );
    return await this.notificationService.getUserNotificationPreferences(
      dto.userId,
    );
  }

  @MessagePattern(NOTIFICATION_PATTERNS.NOTIFICATION_UPDATE_PREFERENCES)
  async updateNotificationPreferences(
    @Payload() dto: UpdateNotificationPreferencesDto,
  ): Promise<NotificationPreferencesResponseDto[]> {
    this.logger.log(
      `⚙️ Updating notification preferences for user: ${dto.userId}`,
    );
    return await this.notificationService.updateNotificationPreferences(dto);
  }
}
