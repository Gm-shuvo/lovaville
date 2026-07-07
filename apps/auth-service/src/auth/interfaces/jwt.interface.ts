export interface RefreshTokenFindResponse {
  id: string;
  token: string;
  userId: string;
  deviceId: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: Date;
  isRevoked: boolean;
}
