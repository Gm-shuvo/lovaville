import { IsBoolean, IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateRefreshTokenDto {
  @IsString()
  token: string;

  @IsString()
  userId: string;

  @IsOptional()
  @IsString()
  deviceId?: string;

  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;

  @IsOptional()
  @IsBoolean()
  isRevoked?: boolean;

  @IsDateString()
  expiresAt: Date;
}
