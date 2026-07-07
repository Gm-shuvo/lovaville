import { NotificationType } from './create-notification.dto';

export class NotificationResponseDto {
  id!: string;
  userId!: string;
  type!: NotificationType;
  title!: string;
  message!: string;
  data?: Record<string, unknown>;
  isRead!: boolean;
  readAt?: Date;
  createdAt!: Date;
  updatedAt!: Date;
  sourceUserId?: string;
  sourceType?: string;
  sourceId?: string;
}

export class NotificationListResponseDto {
  notifications!: NotificationResponseDto[];
  total!: number;
  unreadCount!: number;
  hasMore!: boolean;
}

export class NotificationStatsResponseDto {
  totalNotifications!: number;
  unreadCount!: number;
  readCount!: number;
  notificationsByType!: Record<string, number>;
}
