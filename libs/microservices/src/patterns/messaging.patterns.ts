// ============================================================
// Messaging Service Patterns
// ============================================================

export const MESSAGING_PATTERNS = {
  // Direct Messages
  MESSAGE_SEND: { cmd: 'message_send' },
  MESSAGE_EDIT: { cmd: 'message_edit' },
  MESSAGE_DELETE: { cmd: 'message_delete' },
  MESSAGE_REACT: { cmd: 'message_react' },
  MESSAGE_REMOVE_REACTION: { cmd: 'message_remove_reaction' },

  // Conversations
  CONVERSATION_CREATE_DIRECT: { cmd: 'conversation_create_direct' },
  CONVERSATION_CREATE_GROUP: { cmd: 'conversation_create_group' },
  CONVERSATION_UPDATE_GROUP: { cmd: 'conversation_update_group' },
  CONVERSATION_GET: { cmd: 'conversation_get' },
  CONVERSATION_LIST: { cmd: 'conversation_list' },
  CONVERSATION_LEAVE: { cmd: 'conversation_leave' },

  // Group Management
  GROUP_ADD_MEMBERS: { cmd: 'group_add_members' },
  GROUP_REMOVE_MEMBER: { cmd: 'group_remove_member' },
  GROUP_UPDATE_MEMBER_ROLE: { cmd: 'group_update_member_role' },
  GROUP_GET_MEMBERS: { cmd: 'group_get_members' },

  // Messages
  MESSAGES_GET: { cmd: 'messages_get' },
  MESSAGES_SEARCH: { cmd: 'messages_search' },
  MESSAGES_MARK_READ: { cmd: 'messages_mark_read' },

  // Settings
  CONVERSATION_SETTINGS_UPDATE: { cmd: 'conversation_settings_update' },
  CONVERSATION_SETTINGS_GET: { cmd: 'conversation_settings_get' },

  // Typing Indicators
  TYPING_SET: { cmd: 'typing_set' },
  TYPING_GET: { cmd: 'typing_get' },

  // Admin Conversations
  ADMIN_CONVERSATION_CREATE: { cmd: 'admin_conversation_create' },
  ADMIN_CONVERSATION_GET: { cmd: 'admin_conversation_get' },
  ADMIN_CONVERSATION_GET_USER_ACTIVE: { cmd: 'admin_conversation_get_user_active' },
  ADMIN_CONVERSATION_USER_CLOSE: { cmd: 'admin_conversation_user_close' },
  ADMIN_CONVERSATION_USER_LIST: { cmd: 'admin_conversation_user_list' },
  ADMIN_CONVERSATION_LIST: { cmd: 'admin_conversation_list' },
  ADMIN_CONVERSATION_UPDATE: { cmd: 'admin_conversation_update' },
  ADMIN_CONVERSATION_PENDING_COUNT: { cmd: 'admin_conversation_pending_count' },

  // Real-time Events (for socket service)
  MESSAGE_SENT_EVENT: { cmd: 'message_sent_event' },
  MESSAGE_EDITED_EVENT: { cmd: 'message_edited_event' },
  MESSAGE_DELETED_EVENT: { cmd: 'message_deleted_event' },
  MESSAGE_REACTION_EVENT: { cmd: 'message_reaction_event' },
  CONVERSATION_UPDATED_EVENT: { cmd: 'conversation_updated_event' },
  PARTICIPANT_JOINED_EVENT: { cmd: 'participant_joined_event' },
  PARTICIPANT_LEFT_EVENT: { cmd: 'participant_left_event' },
  TYPING_EVENT: { cmd: 'typing_event' },
} as const;

// ============================================================
// Socket Event Patterns for Real-time Messaging
// ============================================================

export const MESSAGE_SOCKET_PATTERNS = {
  // Incoming (from client)
  MESSAGE_SEND: 'message_send',
  MESSAGE_EDIT: 'message_edit',
  MESSAGE_DELETE: 'message_delete',
  MESSAGE_REACT: 'message_react',
  MESSAGE_REMOVE_REACTION: 'message_remove_reaction',
  MESSAGES_MARK_READ: 'messages_mark_read',
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing_stop',
  JOIN_CONVERSATION: 'join_conversation',
  LEAVE_CONVERSATION: 'leave_conversation',

  // Outgoing (to client)
  MESSAGE_RECEIVED: 'message_received',
  MESSAGE_UPDATED: 'message_updated',
  MESSAGE_DELETED_NOTIFICATION: 'message_deleted',
  MESSAGE_REACTION_ADDED: 'message_reaction_added',
  MESSAGE_REACTION_REMOVED: 'message_reaction_removed',
  MESSAGES_READ_UPDATE: 'messages_read_update',
  TYPING_INDICATOR: 'typing_indicator',
  CONVERSATION_UPDATED: 'conversation_updated',
  PARTICIPANT_JOINED: 'participant_joined',
  PARTICIPANT_LEFT: 'participant_left',
  CONVERSATION_JOINED: 'conversation_joined',
  CONVERSATION_LEFT_NOTIFICATION: 'conversation_left',

  // Delivery Status
  MESSAGE_DELIVERED: 'message_delivered',
  MESSAGE_READ_RECEIPT: 'message_read_receipt',

  // Errors
  MESSAGE_SEND_ERROR: 'message_send_error',
  CONVERSATION_ERROR: 'conversation_error',
  PERMISSION_ERROR: 'permission_error',
} as const;
