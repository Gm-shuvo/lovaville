// ============================================================
// Messaging Routes for API Gateway
// ============================================================

export const MESSAGING_ROUTES = {
  // Direct Conversations
  CREATE_DIRECT_CONVERSATION: '/messaging/conversations/direct',

  // Group Conversations
  CREATE_GROUP_CONVERSATION: '/messaging/conversations/group',
  UPDATE_GROUP_CONVERSATION: '/messaging/conversations/group/:conversationId',
  ADD_GROUP_MEMBERS: '/messaging/conversations/group/:conversationId/members',
  REMOVE_GROUP_MEMBER:
    '/messaging/conversations/group/:conversationId/members/:userId',
  UPDATE_MEMBER_ROLE:
    '/messaging/conversations/group/:conversationId/members/:userId/role',
  LEAVE_CONVERSATION: '/messaging/conversations/:conversationId/leave',

  // Messages
  SEND_MESSAGE: '/messaging/conversations/:conversationId/messages',
  EDIT_MESSAGE: '/messaging/messages/:messageId',
  DELETE_MESSAGE: '/messaging/messages/:messageId',
  REACT_TO_MESSAGE: '/messaging/messages/:messageId/reactions',
  REMOVE_MESSAGE_REACTION: '/messaging/messages/:messageId/reactions',
  MARK_MESSAGES_READ: '/messaging/conversations/:conversationId/read',

  // Queries
  GET_CONVERSATIONS: '/messaging/conversations',
  GET_CONVERSATION: '/messaging/conversations/:conversationId',
  GET_MESSAGES: '/messaging/conversations/:conversationId/messages',
  SEARCH_MESSAGES: '/messaging/conversations/:conversationId/messages/search',

  // Settings
  UPDATE_CONVERSATION_SETTINGS:
    '/messaging/conversations/:conversationId/settings',
  GET_CONVERSATION_SETTINGS:
    '/messaging/conversations/:conversationId/settings',

  // Typing Indicators
  SET_TYPING_INDICATOR: '/messaging/conversations/:conversationId/typing',

  // Group Management
  GET_GROUP_MEMBERS: '/messaging/conversations/group/:conversationId/members',
} as const;
