import { NotificationType } from './create-notification.dto';

// ============================================================================
// NOTIFICATION SOCKET INTERFACES
// ============================================================================

export interface NotificationData {
  id: string;
  userId: string;
  type: NotificationType;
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

export interface NotificationUpdateEvent {
  notification: NotificationData;
  timestamp: Date;
}

export interface UnreadCountUpdateEvent {
  userId: string;
  count: number;
  timestamp: Date;
}

export interface NotificationState {
  latestNotification: NotificationData | null;
  lastUpdate: Date | null;
}

export interface NotificationActions {
  requestUnreadCount: () => void;
  markNotificationRead: (notificationId: string) => void;
}

// ============================================================================
// NOTIFICATION DELIVERY INTERFACES
// ============================================================================

export interface NotificationPayload {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  createdAt: Date;
  sourceUserId?: string;
  sourceType?: string;
  sourceId?: string;
}

export interface NotificationDeliveryRequest {
  targetUserId: string;
  notification: NotificationPayload;
  deliveryOptions?: {
    priority?: 'low' | 'normal' | 'high' | 'urgent';
    persistent?: boolean;
    expiresAt?: Date;
  };
}

export interface BulkNotificationDeliveryRequest {
  targetUserIds: string[];
  notification: NotificationPayload;
  deliveryOptions?: {
    priority?: 'low' | 'normal' | 'high' | 'urgent';
    persistent?: boolean;
    expiresAt?: Date;
  };
}
