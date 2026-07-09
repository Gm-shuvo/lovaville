export const NOTIFICATION_ROUTES = {
  // Core CRUD Operations
  CREATE: '/notifications',
  GET_BY_ID: '/notifications/:id',
  DELETE: '/notifications/:id',

  // User Notifications
  GET_USER_NOTIFICATIONS: '/notifications',
  GET_UNREAD_COUNT: '/notifications/unread-count',

  // Read Status Management
  MARK_READ: '/notifications/:id/read',
  MARK_UNREAD: '/notifications/:id/unread',
  MARK_ALL_READ: '/notifications/mark-all-read',

  // Bulk Operations
  BULK_DELETE: '/notifications/bulk-delete',
  BULK_MARK_READ: '/notifications/bulk-mark-read',

  // User Preferences
  GET_USER_PREFERENCES: '/notifications/preferences',
  UPDATE_PREFERENCES: '/notifications/preferences',

  // Analytics & Stats
  GET_STATS: '/notifications/stats',
  CLEANUP_OLD: '/notifications/cleanup',

  // Admin/Management
  BATCH_CREATE: '/notifications/batch', // For admin/system use
} as const;
