import { IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateSessionDto {
  @IsString()
  userId: string;

  @IsString()
  sessionToken: string;

  @IsString()
  deviceId: string;

  @IsString()
  ipAddress: string;

  @IsString()
  userAgent: string;

  @IsDateString()
  expiresAt: Date;

  @IsOptional()
  @IsString()
  location?: string;
}
