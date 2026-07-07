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

export class RefreshTokenResponseDto {
  id: string;
  userId: string;
  deviceId?: string;
  ipAddress?: string;
  userAgent?: string;
  isRevoked: boolean;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(token: IRefreshToken): RefreshTokenResponseDto {
    const dto = new RefreshTokenResponseDto();
    dto.id = token.id;
    dto.userId = token.userId;
    dto.deviceId = token.deviceId;
    dto.ipAddress = token.ipAddress;
    dto.userAgent = token.userAgent;
    dto.isRevoked = token.isRevoked;
    dto.expiresAt = token.expiresAt;
    dto.createdAt = token.createdAt;
    dto.updatedAt = token.updatedAt;
    return dto;
  }
}

export interface IRefreshToken {
  id: string;
  token: string;
  userId: string;
  deviceId?: string;
  ipAddress?: string;
  userAgent?: string;
  isRevoked: boolean;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
