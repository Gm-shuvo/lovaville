export const SOCKET_PATTERNS = {
  // Notification Delivery
  SOCKET_DELIVER_NOTIFICATION: { cmd: 'socket_deliver_notification' },
  SOCKET_UPDATE_UNREAD_COUNT: { cmd: 'socket_update_unread_count' },
  SOCKET_BROADCAST_NOTIFICATION: { cmd: 'socket_broadcast_notification' },

  // Social Real-time Events
  SOCKET_EMIT_SOCIAL_EVENT: { cmd: 'socket_emit_social_event' },

  // Socket subscribe messages
  HELLO_MESSAGE: 'hello',
  PING_MESSAGE: 'ping',
  PONG_MESSAGE: 'pong',
  UPDATE_ACTIVITY_STATUS: 'update_activity_status',
  GET_MY_PRESENCE: 'get_my_presence',
  GET_FRIENDS_PRESENCE: 'get_friends_presence',
  UPDATE_ONLINE_STATUS_VISIBILITY: 'update_online_status_visibility',
  GET_SERVER_STATUS: 'get_server_status',
  GET_ONLINE_USERS: 'get_online_users',
  GET_TOTAL_CONNECTIONS: 'get_total_connections',
  GET_CONNECTED_CLIENT_IDS: 'get_connected_client_ids',
  IS_CLIENT_CONNECTED: 'is_client_connected',
  GET_TOTAL_ONLINE_USERS: 'get_total_online_users',
  SEND_TO_USER: 'send_to_user',

  // notification patterns
  REQUEST_UNREAD_COUNT: 'request_unread_count',
  MARK_NOTIFICATION_READ: 'mark_notification_read',

  // Outgoing (to client)
  NEW_NOTIFICATION: 'new_notification',
  NOTIFICATION_READ: 'notification_read',
  UNREAD_COUNT_UPDATE: 'unread_count_update',
  BULK_NOTIFICATIONS: 'bulk_notifications',
} as const;
