export const VALIDATION_QUEUE_CONFIG = {
  ESTIMATED_TIME_PER_VALIDATION: 10,
  QUEUE_POSITION_TIME_FACTOR: 3,
} as const;

export const WHEREBY_CONFIG = {
  ROOM_NAME_PREFIX: 'lovaville-validation',
  ROOM_MODE: 'group' as const,
  IS_LOCKED: false,
  FIELDS: ['hostRoomUrl'] as const,
  FETCH_TIMEOUT_MS: 10000,
  DEFAULT_MEETING_DURATION_HOURS: 2,
} as const;
