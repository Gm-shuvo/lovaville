export const SOCIAL_PATTERNS = {
  // Friend Request Management
  SEND_FRIEND_REQUEST: { cmd: 'send_friend_request' },
  ACCEPT_FRIEND_REQUEST: { cmd: 'accept_friend_request' },
  DECLINE_FRIEND_REQUEST: { cmd: 'decline_friend_request' },
  CANCEL_FRIEND_REQUEST: { cmd: 'cancel_friend_request' },

  // Follow Management
  FOLLOW_USER: { cmd: 'follow_user' },
  UNFOLLOW_USER: { cmd: 'unfollow_user' },

  // Friends Management
  UNFRIEND_USER: { cmd: 'unfriend_user' },
  GET_FRIENDS: { cmd: 'get_friends' },
  GET_MUTUAL_FRIENDS: { cmd: 'get_mutual_friends' },

  // Follow Queries
  GET_FOLLOWERS: { cmd: 'get_followers' },
  GET_FOLLOWING: { cmd: 'get_following' },

  // Relationship Status
  GET_RELATIONSHIP_STATUS: { cmd: 'get_relationship_status' },
  GET_USER_RELATIONSHIPS: { cmd: 'get_user_relationships' },

  // Friend Requests Queries
  GET_SENT_FRIEND_REQUESTS: { cmd: 'get_sent_friend_requests' },
  GET_RECEIVED_FRIEND_REQUESTS: { cmd: 'get_received_friend_requests' },

  // Social Stats
  GET_SOCIAL_STATS: { cmd: 'get_social_stats' },

  // Friend Suggestions
  GET_FRIEND_SUGGESTIONS: { cmd: 'get_friend_suggestions' },

  // Bulk Operations
  CHECK_MULTIPLE_RELATIONSHIPS: { cmd: 'check_multiple_relationships' },

  // Winks
  WINK_SEND: { cmd: 'wink_send' },
  WINK_DELETE: { cmd: 'wink_delete' },
  WINKS_GET_RECEIVED: { cmd: 'winks_get_received' },
  WINKS_GET_SENT: { cmd: 'winks_get_sent' },
  WINK_MARK_READ: { cmd: 'wink_mark_read' },
  WINK_CHECK_EXISTS: { cmd: 'wink_check_exists' },

  // ============================================================
  // Posts
  // ============================================================
  POST_CREATE: { cmd: 'post_create' },
  POST_GET: { cmd: 'post_get' },
  POST_DELETE: { cmd: 'post_delete' },
  POSTS_BY_USER: { cmd: 'posts_by_user' },
  FEED_GET: { cmd: 'feed_get' },
  POST_SHARE: { cmd: 'post_share' },
  POST_QUOTE: { cmd: 'post_quote' },

  // ============================================================
  // Comments
  // ============================================================
  COMMENT_CREATE: { cmd: 'comment_create' },
  COMMENTS_LIST: { cmd: 'comments_list' },
  COMMENT_DELETE: { cmd: 'comment_delete' },

  // ============================================================
  // Reactions
  // ============================================================
  POST_REACTION_ADD: { cmd: 'post_reaction_add' },
  POST_REACTION_REMOVE: { cmd: 'post_reaction_remove' },
  POST_REACTIONS_GET: { cmd: 'post_reactions_get' },
  COMMENT_REACTION_ADD: { cmd: 'comment_reaction_add' },
  COMMENT_REACTION_REMOVE: { cmd: 'comment_reaction_remove' },

  // ============================================================
  // Hashtags
  // ============================================================
  HASHTAGS_TRENDING: { cmd: 'hashtags_trending' },
  POSTS_BY_HASHTAG: { cmd: 'posts_by_hashtag' },

  // ============================================================
  // Tag Approval
  // ============================================================
  TAG_APPROVE: { cmd: 'tag_approve' },
  TAG_REJECT: { cmd: 'tag_reject' },
  POSTS_PENDING_TAGS: { cmd: 'posts_pending_tags' },

  // ============================================================
  // Moderation
  // ============================================================
  CONTENT_MODERATION_START: { cmd: 'content_moderation_start' },
  CONTENT_MODERATION_COMPLETE: { cmd: 'content_moderation_complete' },
  CONTENT_MODERATION_FAILED: { cmd: 'content_moderation_failed' },
  MODERATION_GET_BY_CONTENT_ID: { cmd: 'moderation_get_by_content_id' },
  MODERATION_GET_STATS: { cmd: 'moderation_get_stats' },

  // Admin Moderation Actions
  MODERATION_GET_PENDING_POSTS: { cmd: 'moderation_get_pending_posts' },
  MODERATION_GET_PENDING_COMMENTS: { cmd: 'moderation_get_pending_comments' },
  MODERATION_APPROVE_CONTENT: { cmd: 'moderation_approve_content' },
  MODERATION_REJECT_CONTENT: { cmd: 'moderation_reject_content' },

  // ============================================================
  // Admin Videos
  // ============================================================
  ADMIN_VIDEO_CREATE: { cmd: 'admin_video_create' },
  ADMIN_VIDEO_LIST: { cmd: 'admin_video_list' },
  ADMIN_VIDEO_GET: { cmd: 'admin_video_get' },
  ADMIN_VIDEO_UPDATE: { cmd: 'admin_video_update' },
  ADMIN_VIDEO_DELETE: { cmd: 'admin_video_delete' },
  ADMIN_VIDEO_PUBLISH: { cmd: 'admin_video_publish' },
  ADMIN_VIDEO_UNPUBLISH: { cmd: 'admin_video_unpublish' },
  ADMIN_VIDEO_LIST_PUBLISHED: { cmd: 'admin_video_list_published' },
} as const;
