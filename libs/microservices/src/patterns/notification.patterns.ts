export const NOTIFICATION_PATTERNS = {
  // Core CRUD Operations
  NOTIFICATION_CREATE: { cmd: 'notification_create' },
  NOTIFICATION_GET_BY_ID: { cmd: 'notification_get_by_id' },
  NOTIFICATION_DELETE: { cmd: 'notification_delete' },

  // User Notifications
  NOTIFICATION_GET_USER_NOTIFICATIONS: {
    cmd: 'notification_get_user_notifications',
  },
  NOTIFICATION_GET_UNREAD_COUNT: { cmd: 'notification_get_unread_count' },

  // Read Status Management
  NOTIFICATION_MARK_READ: { cmd: 'notification_mark_read' },
  NOTIFICATION_MARK_UNREAD: { cmd: 'notification_mark_unread' },
  NOTIFICATION_MARK_ALL_READ: { cmd: 'notification_mark_all_read' },

  // Bulk Operations
  NOTIFICATION_BULK_DELETE: { cmd: 'notification_bulk_delete' },
  NOTIFICATION_BULK_MARK_READ: { cmd: 'notification_bulk_mark_read' },

  // User Preferences
  NOTIFICATION_GET_USER_PREFERENCES: {
    cmd: 'notification_get_user_preferences',
  },
  NOTIFICATION_UPDATE_PREFERENCES: { cmd: 'notification_update_preferences' },

  // Delivery & Socket Integration
  NOTIFICATION_SEND_REAL_TIME: { cmd: 'notification_send_real_time' },
  NOTIFICATION_BATCH_CREATE: { cmd: 'notification_batch_create' },

  // Analytics & Stats
  NOTIFICATION_GET_STATS: { cmd: 'notification_get_stats' },
  NOTIFICATION_CLEANUP_OLD: { cmd: 'notification_cleanup_old' },
} as const;
