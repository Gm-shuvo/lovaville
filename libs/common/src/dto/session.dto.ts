export class SessionResponseDto {
  id!: string;
  deviceId!: string;
  ipAddress!: string;
  userAgent!: string;
  location?: string;
  lastActivity!: Date;
  createdAt!: Date;
}

export class SessionStatsDto {
  activeSessionsCount!: number;
  totalSessionsCount!: number;
  maxSessionsAllowed!: number;
}
