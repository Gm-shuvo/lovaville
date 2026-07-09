import { IsOptional, IsString } from 'class-validator';

export class RefreshTokenRequestDto {
  @IsString()
  refreshToken: string;

  @IsString()
  deviceId: string;

  @IsString()
  ipAddress: string;

  @IsString()
  userAgent: string;
}

export class LogoutRequestDto {
  @IsString()
  refreshToken: string;

  @IsString()
  userId: string;

  @IsOptional()
  @IsString()
  sessionToken?: string;
}

export class LogoutAllRequestDto {
  @IsString()
  userId: string;

  @IsOptional()
  @IsString()
  sessionToken?: string;
}

export class EmergencyRevokeDto {
  @IsString()
  userId: string;

  @IsString()
  reason: string;
}
