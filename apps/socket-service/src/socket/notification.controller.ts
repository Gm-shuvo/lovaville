import { SOCKET_PATTERNS } from '@app/microservices';
import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  NotificationDeliveryRequest,
  NotificationHandler,
  NotificationPayload,
} from './handlers/notification.handler';
import { SocketGateway } from './socket.gateway';

/**
 * Notification Controller for Socket Service
 *
 * This controller handles TCP microservice requests for notification delivery.
 * It acts as a bridge between microservice requests and the notification handler.
 */
@Controller()
export class NotificationController {
  private readonly logger = new Logger(NotificationController.name);

  constructor(
    private readonly notificationHandler: NotificationHandler,
    private readonly socketGateway: SocketGateway,
  ) {}

  /**
   * Check if an event type is a messaging event
   */
  private isMessagingEvent(eventType: string): boolean {
    const messagingEvents = [
      'message_received',
      'message_updated',
      'message_deleted',
      'message_reaction_added',
      'message_reaction_removed',
      'conversation_updated',
      'participant_joined',
      'participant_left',
      'typing_indicator',
      'messages_read_update',
    ];
    return messagingEvents.includes(eventType);
  }

  /**
   * Handle notification delivery request from notification service
   */
  @MessagePattern(SOCKET_PATTERNS.SOCKET_DELIVER_NOTIFICATION)
  handleDeliverNotification(@Payload() data: NotificationDeliveryRequest): {
    success: boolean;
    message?: string;
    delivered?: boolean;
  } {
    try {
      this.logger.log(
        `📬 Received notification delivery request for user ${data.targetUserId}`,
      );

      const delivered =
        this.notificationHandler.deliverNotificationToUser(data);

      return {
        success: true,
        delivered,
        message: delivered
          ? 'Notification delivered successfully'
          : 'User is offline or delivery failed',
      };
    } catch (error) {
      this.logger.error(
        `❌ Failed to process notification delivery request:`,
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        delivered: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Handle unread count update request from notification service
   */
  @MessagePattern(SOCKET_PATTERNS.SOCKET_UPDATE_UNREAD_COUNT)
  handleUpdateUnreadCount(@Payload() data: { userId: string; count: number }): {
    success: boolean;
    message?: string;
    updated?: boolean;
  } {
    try {
      this.logger.debug(
        `📊 Received unread count update request for user ${data.userId}: ${data.count}`,
      );

      const updated = this.notificationHandler.updateUnreadCount(
        data.userId,
        data.count,
      );

      return {
        success: true,
        updated,
        message: updated
          ? 'Unread count updated successfully'
          : 'Failed to update unread count',
      };
    } catch (error) {
      this.logger.error(
        `❌ Failed to process unread count update:`,
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        updated: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Handle broadcast notification request from notification service
   */
  @MessagePattern(SOCKET_PATTERNS.SOCKET_BROADCAST_NOTIFICATION)
  handleBroadcastNotification(@Payload() notification: NotificationPayload): {
    success: boolean;
    message?: string;
    stats?: object;
  } {
    try {
      this.logger.log(
        `📢 Received broadcast notification request: ${notification.id}`,
      );

      this.notificationHandler.broadcastNotificationToAllUsers(notification);

      const stats = this.notificationHandler.getNotificationDeliveryStats();

      return {
        success: true,
        message: 'Notification broadcasted successfully',
        stats,
      };
    } catch (error) {
      this.logger.error(
        `❌ Failed to process broadcast notification:`,
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Handle social event emission request from social service
   */
  @MessagePattern(SOCKET_PATTERNS.SOCKET_EMIT_SOCIAL_EVENT)
  handleEmitSocialEvent(
    @Payload()
    data: {
      eventType: string;
      targetUserIds?: string[];
      broadcastToAll?: boolean;
      eventData: Record<string, unknown>;
    },
  ): {
    success: boolean;
    message: string;
    timestamp: Date;
  } {
    const { eventType, targetUserIds, broadcastToAll, eventData } = data;

    this.logger.log(`🔄 Emitting social event: ${eventType}`);
    this.logger.debug(`Event data:`, eventData);

    try {
      if (broadcastToAll) {
        // Broadcast to all connected users
        this.socketGateway.broadcastToAllUsers(eventType, eventData);
        this.logger.log(
          `✅ Broadcasted social event '${eventType}' to all users`,
        );
      } else if (targetUserIds && targetUserIds.length > 0) {
        // Send to specific users
        this.socketGateway.emitToUsers(eventType, eventData, targetUserIds);

        // For messaging events, also emit to conversation room if conversationId is present
        if (eventData.conversationId && this.isMessagingEvent(eventType)) {
          this.socketGateway.emitToConversation(
            eventData.conversationId as string,
            eventType,
            eventData,
          );
        }

        this.logger.log(
          `✅ Emitted social event '${eventType}' to ${targetUserIds.length} users`,
        );
      } else {
        this.logger.warn(
          `⚠️ No target users specified for social event '${eventType}'`,
        );
        return {
          success: false,
          message: 'No target users specified',
          timestamp: new Date(),
        };
      }

      return {
        success: true,
        message: `Social event '${eventType}' emitted successfully`,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(
        `❌ Failed to emit social event '${eventType}':`,
        error,
      );
      return {
        success: false,
        message: `Failed to emit social event '${eventType}'`,
        timestamp: new Date(),
      };
    }
  }
}
