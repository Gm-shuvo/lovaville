import {
  BaseResponseDto,
  BulkMarkReadDto,
  CreateNotificationAdminDto,
  CreateNotificationClientDto,
  CreateNotificationDto,
  GetNotificationByIdDto,
  GetNotificationPreferencesDto,
  GetUnreadCountDto,
  GetUserNotificationsDto,
  MarkAllReadDto,
  MarkNotificationReadDto,
  MicroserviceClient,
  NotificationListResponseDto,
  NotificationPreferencesResponseDto,
  NotificationResponseDto,
  NotificationStatsResponseDto,
  NotificationType,
  UpdateNotificationPreferencesDto,
} from '@app/common';
import {
  MICROSERVICE_TOKENS,
  NOTIFICATION_PATTERNS,
  USER_PATTERNS,
} from '@app/microservices';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';

/**
 * Notification Controller for API Gateway
 *
 * This controller exposes RESTful endpoints for notification management
 * and forwards requests to the notification microservice via TCP.
 *
 * All endpoints require JWT authentication and user context.
 */
@Controller('notifications')
@UseGuards(JwtGuard)
export class NotificationsController {
  private readonly logger = new Logger(NotificationsController.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    @Inject(MICROSERVICE_TOKENS.NOTIFICATION_SERVICE)
    private readonly notificationService: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
  ) {}

  // ============================================================================
  // CORE CRUD OPERATIONS
  // ============================================================================

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createNotification(
    @Body() createNotificationDto: CreateNotificationClientDto,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<NotificationResponseDto>> {
    this.logger.log(`📬 Creating notification for user: ${userId}`);

    // Validate enum type
    if (!Object.values(NotificationType).includes(createNotificationDto.type)) {
      throw new Error(
        `Invalid notification type: ${createNotificationDto.type}`,
      );
    }

    // Create full DTO with userId from JWT token
    const dto: CreateNotificationDto = {
      ...createNotificationDto,
      userId,
      title: createNotificationDto.title.trim(),
      message: createNotificationDto.message.trim(),
    };

    return await this.microserviceClient.sendAndWrap<NotificationResponseDto>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
      dto,
      { operation: 'create notification' },
    );
  }

  @Post('admin/send-to-user')
  @HttpCode(HttpStatus.CREATED)
  async createNotificationForUser(
    @Body() createNotificationDto: CreateNotificationAdminDto,
    @CurrentUser('sub') adminUserId: string,
  ): Promise<BaseResponseDto<NotificationResponseDto>> {
    this.logger.log(
      `📬 Admin ${adminUserId} creating notification for user: ${createNotificationDto.targetUserId}`,
    );

    // Validate that we're not sending to the same user using wrong endpoint
    if (createNotificationDto.targetUserId === adminUserId) {
      this.logger.warn(
        `Admin ${adminUserId} trying to send to self via admin endpoint`,
      );
    }

    // Validate enum type
    if (!Object.values(NotificationType).includes(createNotificationDto.type)) {
      throw new Error(
        `Invalid notification type: ${createNotificationDto.type}`,
      );
    }

    // Create full DTO with targetUserId as the recipient and adminUserId as source
    const dto: CreateNotificationDto = {
      userId: createNotificationDto.targetUserId,
      type: createNotificationDto.type,
      title: createNotificationDto.title.trim(),
      message: createNotificationDto.message.trim(),
      data: createNotificationDto.data,
      sourceUserId: adminUserId, // Track who sent the notification
      sourceType: 'admin_test',
      sourceId: createNotificationDto.sourceId,
    };

    return await this.microserviceClient.sendAndWrap<NotificationResponseDto>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
      dto,
      { operation: 'admin create notification for user' },
    );
  }

  // ============================================================================
  // USER NOTIFICATIONS - PUT SPECIFIC ROUTES FIRST
  // ============================================================================

  @Get()
  @HttpCode(HttpStatus.OK)
  async getUserNotifications(
    @CurrentUser('sub') userId: string,
    @Query('type') type?: string,
    @Query('unreadOnly') unreadOnly?: string,
    @Query('readOnly') readOnly?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<BaseResponseDto<NotificationListResponseDto>> {
    this.logger.log(`📋 Getting notifications for user: ${userId}`);

    // Validate enum type safely
    let validatedType: NotificationType | undefined;
    if (
      type &&
      Object.values(NotificationType).includes(type as NotificationType)
    ) {
      validatedType = type as NotificationType;
    }

    const dto: GetUserNotificationsDto = {
      userId,
      type: validatedType,
      unreadOnly: unreadOnly === 'true',
      readOnly: readOnly === 'true',
      limit: limit
        ? Math.min(Math.max(Number(limit) || 20, 1), 100)
        : undefined,
      offset: offset ? Math.max(Number(offset) || 0, 0) : undefined,
    };

    return await this.microserviceClient.sendAndWrap<NotificationListResponseDto>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_GET_USER_NOTIFICATIONS,
      dto,
      { operation: 'get user notifications' },
    );
  }

  @Get('unread-count')
  @HttpCode(HttpStatus.OK)
  async getUnreadCount(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ count: number }>> {
    this.logger.log(`🔢 Getting unread count for user: ${userId}`);

    const dto: GetUnreadCountDto = { userId };

    return await this.microserviceClient.sendAndWrap<{ count: number }>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_GET_UNREAD_COUNT,
      dto,
      { operation: 'get unread count' },
    );
  }

  @Get('stats')
  @HttpCode(HttpStatus.OK)
  async getNotificationStats(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<NotificationStatsResponseDto>> {
    this.logger.log(`📊 Getting notification stats for user: ${userId}`);

    return await this.microserviceClient.sendAndWrap<NotificationStatsResponseDto>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_GET_STATS,
      userId,
      { operation: 'get notification stats' },
    );
  }

  // ============================================================================
  // NOTIFICATION PREFERENCES - MUST COME BEFORE DYNAMIC ROUTES
  // ============================================================================

  @Get('preferences')
  @HttpCode(HttpStatus.OK)
  async getUserNotificationPreferences(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<NotificationPreferencesResponseDto[]>> {
    this.logger.log(`⚙️ Getting notification preferences for user: ${userId}`);

    const dto: GetNotificationPreferencesDto = { userId };

    return await this.microserviceClient.sendAndWrap<
      NotificationPreferencesResponseDto[]
    >(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_GET_USER_PREFERENCES,
      dto,
      { operation: 'get user notification preferences' },
    );
  }

  @Patch('preferences')
  @HttpCode(HttpStatus.OK)
  async updateNotificationPreferences(
    @Body() preferences: UpdateNotificationPreferencesDto['preferences'],
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<NotificationPreferencesResponseDto[]>> {
    this.logger.log(`⚙️ Updating notification preferences for user: ${userId}`);

    const dto: UpdateNotificationPreferencesDto = {
      userId,
      preferences,
    };

    return await this.microserviceClient.sendAndWrap<
      NotificationPreferencesResponseDto[]
    >(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_UPDATE_PREFERENCES,
      dto,
      { operation: 'update notification preferences' },
    );
  }

  // PUT DYNAMIC ROUTES LAST (:id parameter routes)
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getNotificationById(
    @Param('id') notificationId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<NotificationResponseDto>> {
    this.logger.log(
      `🔍 Getting notification: ${notificationId} for user: ${userId}`,
    );

    const dto: GetNotificationByIdDto = { notificationId };

    return await this.microserviceClient.sendAndWrap<NotificationResponseDto>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_GET_BY_ID,
      dto,
      { operation: 'get notification by id' },
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteNotification(
    @Param('id') notificationId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ message: string }>> {
    this.logger.log(
      `🗑️ Deleting notification: ${notificationId} for user: ${userId}`,
    );

    return await this.microserviceClient.sendAndWrap<{ message: string }>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_DELETE,
      notificationId,
      { operation: 'delete notification' },
    );
  }

  // ============================================================================
  // READ STATUS MANAGEMENT
  // ============================================================================

  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  async markNotificationRead(
    @Param('id') notificationId: string,
    @Body() body: { isRead?: boolean } = {},
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<NotificationResponseDto>> {
    this.logger.log(
      `📖 Marking notification ${notificationId} as read for user: ${userId}`,
    );

    const dto: MarkNotificationReadDto = {
      notificationId,
      isRead: body.isRead ?? true,
    };

    return await this.microserviceClient.sendAndWrap<NotificationResponseDto>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_MARK_READ,
      dto,
      { operation: 'mark notification read' },
    );
  }

  @Patch(':id/unread')
  @HttpCode(HttpStatus.OK)
  async markNotificationUnread(
    @Param('id') notificationId: string,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<NotificationResponseDto>> {
    this.logger.log(
      `📗 Marking notification ${notificationId} as unread for user: ${userId}`,
    );

    const dto: MarkNotificationReadDto = {
      notificationId,
      isRead: false,
    };

    return await this.microserviceClient.sendAndWrap<NotificationResponseDto>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_MARK_UNREAD,
      dto,
      { operation: 'mark notification unread' },
    );
  }

  @Patch('mark-all-read')
  @HttpCode(HttpStatus.OK)
  async markAllRead(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ count: number; message: string }>> {
    this.logger.log(`📚 Marking all notifications as read for user: ${userId}`);

    const dto: MarkAllReadDto = { userId };

    return await this.microserviceClient.sendAndWrap<{
      count: number;
      message: string;
    }>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_MARK_ALL_READ,
      dto,
      { operation: 'mark all notifications read' },
    );
  }

  // ============================================================================
  // BULK OPERATIONS
  // ============================================================================

  @Delete('bulk-delete')
  @HttpCode(HttpStatus.OK)
  async bulkDeleteNotifications(
    @Body() body: { notificationIds: string[] },
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ count: number; message: string }>> {
    this.logger.log(
      `🗑️ Bulk deleting ${body.notificationIds.length} notifications for user: ${userId}`,
    );

    return await this.microserviceClient.sendAndWrap<{
      count: number;
      message: string;
    }>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_BULK_DELETE,
      body.notificationIds,
      { operation: 'bulk delete notifications' },
    );
  }

  @Patch('bulk-mark-read')
  @HttpCode(HttpStatus.OK)
  async bulkMarkRead(
    @Body() bulkMarkReadDto: BulkMarkReadDto,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ count: number; message: string }>> {
    this.logger.log(
      `📚 Bulk marking ${bulkMarkReadDto.notificationIds.length} notifications for user: ${userId}`,
    );

    return await this.microserviceClient.sendAndWrap<{
      count: number;
      message: string;
    }>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_BULK_MARK_READ,
      bulkMarkReadDto,
      { operation: 'bulk mark notifications read' },
    );
  }

  // ============================================================================
  // USER MANAGEMENT FOR TESTING
  // ============================================================================

  @Get('users/for-testing')
  @HttpCode(HttpStatus.OK)
  async getUsersForTesting(
    @CurrentUser('sub') userId: string,
    @Query('limit') limit?: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): Promise<BaseResponseDto<any[]>> {
    this.logger.log(`🔍 Getting users for testing by user: ${userId}`);

    const limitNum = limit ? Math.min(Math.max(Number(limit), 1), 100) : 10;

    const users = await this.microserviceClient.sendAndWrap<
      Array<{
        id: string;
        email: string;
        name: string;
        isCurrentUser: boolean;
      }>
    >(
      this.userService,
      USER_PATTERNS.USER_GET_FOR_TESTING,
      { currentUserId: userId, limit: limitNum },
      { operation: 'get users for testing' },
    );

    return {
      success: users.success,
      data: users.data ?? [],
      message: users.message ?? 'Users retrieved successfully',
    };
  }

  // ============================================================================
  // ANALYTICS & STATS (moved to earlier in file to avoid route conflicts)
  // ============================================================================

  // ============================================================================
  // ADMIN/SYSTEM OPERATIONS (Optional - for system/admin use)
  // ============================================================================

  @Post('batch')
  @HttpCode(HttpStatus.CREATED)
  async batchCreateNotifications(
    @Body() notifications: CreateNotificationDto[],
    @CurrentUser('sub') adminUserId: string,
  ): Promise<BaseResponseDto<NotificationResponseDto[]>> {
    this.logger.log(
      `📦 Batch creating ${notifications.length} notifications by admin: ${adminUserId}`,
    );

    return await this.microserviceClient.sendAndWrap<NotificationResponseDto[]>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_BATCH_CREATE,
      notifications,
      { operation: 'batch create notifications' },
    );
  }

  @Delete('cleanup')
  @HttpCode(HttpStatus.OK)
  async cleanupOldNotifications(
    @CurrentUser('sub') adminUserId: string,
    @Query('daysOld') daysOld?: string,
  ): Promise<BaseResponseDto<{ count: number; message: string }>> {
    this.logger.log(
      `🧹 Cleaning up old notifications by admin: ${adminUserId}`,
    );

    const days = daysOld ? Number(daysOld) : 90;

    return await this.microserviceClient.sendAndWrap<{
      count: number;
      message: string;
    }>(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_CLEANUP_OLD,
      days,
      { operation: 'cleanup old notifications' },
    );
  }
}
