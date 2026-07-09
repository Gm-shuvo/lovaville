import { SOCKET_PATTERNS } from '@app/microservices';
import { Injectable } from '@nestjs/common';
import { Socket } from 'socket.io';
import { BaseSocketHandler, ISocketGateway } from './base-socket.handler';

// ============================================================================
// TYPE DEFINITIONS FOR NOTIFICATIONS
// ============================================================================

export interface NotificationPayload {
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

export interface NotificationDeliveryRequest {
  targetUserId: string;
  notification: NotificationPayload;
  skipIfOffline?: boolean;
}

export interface BulkNotificationDeliveryRequest {
  notifications: NotificationDeliveryRequest[];
  skipIfOffline?: boolean;
}

export interface UnreadCountUpdate {
  userId: string;
  count: number;
  timestamp: Date;
}

/**
 * Notification Handler for Socket Events
 *
 * Handles all notification-related WebSocket events and real-time delivery
 */
@Injectable()
export class NotificationHandler extends BaseSocketHandler {
  private gateway: ISocketGateway | null = null;

  constructor() {
    super('NotificationHandler');
  }

  /**
   * Initialize the handler with gateway reference
   */
  initialize(gateway: ISocketGateway): void {
    this.gateway = gateway;
    this.logger.log('🔔 Notification handler initialized');
  }

  /**
   * Register notification-related event handlers
   */
  registerEventHandlers(_gateway: ISocketGateway): void {
    this.logger.log('📝 Registering notification event handlers');

    // Note: In a real implementation, we would register event handlers here
    // But since we're using decorators in the gateway, we'll keep the handler methods
    // and call them from the gateway's decorated methods
  }

  /**
   * Handle client request for current unread count
   */
  handleRequestUnreadCount(client: Socket): void {
    const userInfo = this.getAuthenticatedUser(this.gateway!, client.id);

    if (!userInfo) {
      client.emit('error', {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    try {
      // In a real implementation, you'd call the notification service
      // For now, we'll emit a placeholder response
      client.emit(SOCKET_PATTERNS.UNREAD_COUNT_UPDATE, {
        count: 0, // This would come from notification service
        timestamp: new Date(),
      });

      this.logger.debug(`🔔 Unread count request from ${userInfo.user.email}`);
    } catch (error) {
      this.logger.error(
        `Failed to get unread count for user ${userInfo.userId}:`,
        error,
      );
      client.emit('error', {
        message: 'Failed to get unread count',
        code: 'FETCH_ERROR',
      });
    }
  }

  /**
   * Handle client marking notification as read
   */
  handleMarkNotificationRead(
    client: Socket,
    data: { notificationId: string },
  ): void {
    const userInfo = this.getAuthenticatedUser(this.gateway!, client.id);

    if (!userInfo) {
      client.emit('error', {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    const { notificationId } = data;

    if (!notificationId) {
      client.emit('error', {
        message: 'notificationId is required',
        code: 'INVALID_PARAMETER',
      });
      return;
    }

    try {
      // In a real implementation, you'd call the notification service
      // to mark the notification as read

      client.emit(SOCKET_PATTERNS.NOTIFICATION_READ, {
        notificationId,
        timestamp: new Date(),
      });

      this.logger.debug(
        `📖 Notification ${notificationId} marked as read by ${userInfo.user.email}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to mark notification as read for user ${userInfo.userId}:`,
        error,
      );
      client.emit('error', {
        message: 'Failed to mark notification as read',
        code: 'UPDATE_FAILED',
      });
    }
  }

  /**
   * Deliver a single notification to a specific user
   */
  deliverNotificationToUser(request: NotificationDeliveryRequest): boolean {
    if (!this.gateway) {
      this.logger.error('Gateway not initialized');
      return false;
    }

    const { targetUserId, notification, skipIfOffline = true } = request;

    try {
      // Check if user is online (simplified check)
      const isOnline = this.isUserOnline(targetUserId);

      if (!isOnline && skipIfOffline) {
        this.logger.debug(
          `📱 User ${targetUserId} is offline, skipping notification delivery`,
        );
        return false;
      }

      // Send notification to user's room
      const delivered = this.sendToUser(
        this.gateway,
        targetUserId,
        SOCKET_PATTERNS.NEW_NOTIFICATION,
        {
          notification,
          timestamp: new Date(),
        },
      );

      if (delivered) {
        this.logger.log(
          `🔔 Delivered notification ${notification.id} to user ${targetUserId}`,
        );
      }

      return delivered;
    } catch (error) {
      this.logger.error(
        `Failed to deliver notification ${notification.id} to user ${targetUserId}:`,
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }

  /**
   * Deliver multiple notifications to users
   */
  deliverBulkNotifications(request: BulkNotificationDeliveryRequest): {
    delivered: number;
    failed: number;
  } {
    const { notifications, skipIfOffline = true } = request;
    let delivered = 0;
    let failed = 0;

    this.logger.log(
      `📦 Starting bulk notification delivery for ${notifications.length} notifications`,
    );

    for (const notificationRequest of notifications) {
      try {
        const success = this.deliverNotificationToUser({
          ...notificationRequest,
          skipIfOffline,
        });

        if (success) {
          delivered++;
        } else {
          failed++;
        }
      } catch (error) {
        this.logger.error(
          `Failed to deliver notification ${notificationRequest.notification.id}:`,
          error,
        );
        failed++;
      }
    }

    this.logger.log(
      `📊 Bulk notification delivery complete: ${delivered} delivered, ${failed} failed`,
    );

    return { delivered, failed };
  }

  /**
   * Update unread count for a specific user
   */
  updateUnreadCount(userId: string, count: number): boolean {
    if (!this.gateway) {
      this.logger.error('Gateway not initialized');
      return false;
    }

    try {
      const updateData: UnreadCountUpdate = {
        userId,
        count,
        timestamp: new Date(),
      };

      const delivered = this.sendToUser(
        this.gateway,
        userId,
        SOCKET_PATTERNS.UNREAD_COUNT_UPDATE,
        updateData,
      );

      if (delivered) {
        this.logger.debug(
          `📊 Updated unread count for user ${userId}: ${count}`,
        );
      }

      return delivered;
    } catch (error) {
      this.logger.error(
        `Failed to update unread count for user ${userId}:`,
        error,
      );
      return false;
    }
  }

  /**
   * Broadcast notification to all online users (for system announcements)
   */
  broadcastNotificationToAllUsers(notification: NotificationPayload): void {
    if (!this.gateway) {
      this.logger.error('Gateway not initialized');
      return;
    }

    try {
      this.broadcastToAll(this.gateway, SOCKET_PATTERNS.NEW_NOTIFICATION, {
        notification,
        timestamp: new Date(),
      });

      this.logger.log(
        `📢 Broadcasted notification ${notification.id} to all online users`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to broadcast notification ${notification.id}:`,
        error,
      );
    }
  }

  /**
   * Get notification delivery statistics
   */
  getNotificationDeliveryStats(): {
    totalConnections: number;
    authenticatedUsers: number;
  } {
    if (!this.gateway) {
      return {
        totalConnections: 0,
        authenticatedUsers: 0,
      };
    }

    return {
      totalConnections: this.gateway.server.engine.clientsCount || 0,
      authenticatedUsers: this.gateway.authenticatedUsers.size,
    };
  }

  /**
   * Helper method to check if a user is currently online
   */
  private isUserOnline(userId: string): boolean {
    if (!this.gateway) {
      return false;
    }

    // Simple check: see if user has any authenticated connections
    for (const [, userInfo] of this.gateway.authenticatedUsers) {
      if (userInfo.userId === userId) {
        return true;
      }
    }
    return false;
  }
}
