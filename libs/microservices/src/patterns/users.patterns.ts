export const USER_PATTERNS = {
  USER_CREATE: { cmd: 'user_create' },
  USER_FIND_BY_ID: { cmd: 'user_find_by_id' },
  USER_FIND_BY_EMAIL: { cmd: 'user_find_by_email' },
  USER_FIND_BY_SLUG: { cmd: 'user_find_by_slug' },
  USER_UPDATE: { cmd: 'user_update' },
  USER_DELETE: { cmd: 'user_delete' },
  USER_DELETE_SELF: { cmd: 'user_delete_self' }, // User-initiated account deletion
  USER_CLEANUP_DATA: { cmd: 'user_cleanup_data' }, // Cleanup user data in service
  USER_LIST: { cmd: 'user_list' },
  USER_SEARCH: { cmd: 'user_search' },
  USER_VALIDATE: { cmd: 'user_validate' },
  USER_BULK_FIND_BY_IDS: { cmd: 'user_bulk_find_by_ids' },
  USER_GET_FOR_TESTING: { cmd: 'user_get_for_testing' }, // For notification testing

  // Identity Verification
  USER_UPDATE_IDENTITY_VERIFICATION: { cmd: 'user_update_identity_verification' },
  USER_CREATE_VERIFICATION_SESSION: { cmd: 'user_create_verification_session' },
  USER_VERIFY_IDENTITY_SESSION: { cmd: 'user_verify_identity_session' },

  // ============================================================================
  // Admin User Management Patterns
  // ============================================================================
  ADMIN_GET_USER_LIST: { cmd: 'admin_get_user_list' },
  ADMIN_UPDATE_USER_STATUS: { cmd: 'admin_update_user_status' },
  ADMIN_UPDATE_IDENTITY_VERIFICATION: { cmd: 'admin_update_identity_verification' },
  ADMIN_GET_PENDING_COUNT: { cmd: 'admin_get_pending_count' },
  ADMIN_GET_USERS_BY_STATUS: { cmd: 'admin_get_users_by_status' },

  // Enhanced Admin Operations
  ADMIN_GET_USER_DETAIL: { cmd: 'admin_get_user_detail' },
  ADMIN_GET_USER_STATISTICS: { cmd: 'admin_get_user_statistics' },
  ADMIN_GET_USER_GROWTH_STATS: { cmd: 'admin_get_user_growth_stats' },
  ADMIN_GET_USER_DEMOGRAPHICS: { cmd: 'admin_get_user_demographics' },
  ADMIN_ADVANCED_USER_SEARCH: { cmd: 'admin_advanced_user_search' },

  // Bulk Operations
  ADMIN_BULK_USER_ACTION: { cmd: 'admin_bulk_user_action' },

  // Session Management
  ADMIN_GET_USER_SESSIONS: { cmd: 'admin_get_user_sessions' },
  ADMIN_FORCE_LOGOUT: { cmd: 'admin_force_logout' },

  // User Activity & Audit
  ADMIN_GET_USER_ACTIVITY: { cmd: 'admin_get_user_activity' },
  ADMIN_GET_ADMIN_ACTION_LOG: { cmd: 'admin_get_admin_action_log' },

  // Content Moderation Admin
  ADMIN_GET_FLAGGED_CONTENT: { cmd: 'admin_get_flagged_content' },
  ADMIN_MODERATE_CONTENT: { cmd: 'admin_moderate_content' },
  ADMIN_GET_MODERATION_STATS: { cmd: 'admin_get_moderation_stats' },
} as const;

export const PROFILE_PATTERNS = {
  PROFILE_CREATE: { cmd: 'profile_create' },
  PROFILE_FIND_BY_USER_ID: { cmd: 'profile_find_by_user_id' },
  PROFILE_UPDATE: { cmd: 'profile_update' },
  PROFILE_DELETE: { cmd: 'profile_delete' },
  PROFILE_BIO_APPROVE: { cmd: 'profile_bio_approve' },
  PROFILE_BIO_REJECT: { cmd: 'profile_bio_reject' },
  PROFILE_BIO_PENDING: { cmd: 'profile_bio_pending' },
} as const;

export const RELATIONSHIP_TAG_PATTERNS = {
  TAG_CREATE: { cmd: 'relationship_tag_create' },
  TAG_APPROVE: { cmd: 'relationship_tag_approve' },
  TAG_REJECT: { cmd: 'relationship_tag_reject' },
  TAG_DELETE: { cmd: 'relationship_tag_delete' },
  TAG_GET_PENDING: { cmd: 'relationship_tag_get_pending' },
  TAG_GET_APPROVED: { cmd: 'relationship_tag_get_approved' },
  TAG_GET_MY_PENDING: { cmd: 'relationship_tag_get_my_pending' },
} as const;

export const PROFILE_REPORT_PATTERNS = {
  REPORT_CREATE: { cmd: 'profile_report_create' },
  REPORT_GET_ALL: { cmd: 'profile_report_get_all' },
  REPORT_GET_BY_ID: { cmd: 'profile_report_get_by_id' },
  REPORT_PROCESS: { cmd: 'profile_report_process' },
  REPORT_GET_PENDING_COUNT: { cmd: 'profile_report_get_pending_count' },
  REPORT_HAS_REPORTED: { cmd: 'profile_report_has_reported' },
} as const;

export const CITY_PATTERNS = {
  SEARCH_CITIES: { cmd: 'city_search_cities' },
} as const;

export const VALIDATION_QUEUE_PATTERNS = {
  VALIDATION_REQUEST: { cmd: 'validation_request' },
  VALIDATION_GET_STATUS: { cmd: 'validation_get_status' },
  VALIDATION_GET_QUEUE: { cmd: 'validation_get_queue' },
  VALIDATION_START: { cmd: 'validation_start' },
  VALIDATION_COMPLETE: { cmd: 'validation_complete' },
  VALIDATION_CANCEL: { cmd: 'validation_cancel' },
  VALIDATION_SET_ADMIN_AVAILABILITY: { cmd: 'validation_set_admin_availability' },
  VALIDATION_GET_ADMIN_AVAILABILITY: { cmd: 'validation_get_admin_availability' },
  VALIDATION_CHECK_ADMIN_AVAILABLE: { cmd: 'validation_check_admin_available' },
  VALIDATION_GET_STATS: { cmd: 'validation_get_stats' },
} as const;
