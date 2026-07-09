import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { TokenType } from '../../generated/prisma';

export class CreateBlacklistedTokenDto {
  @IsString()
  jti: string;

  @IsEnum(TokenType)
  tokenType: TokenType;

  @IsDateString()
  expiresAt: Date;

  @IsOptional()
  @IsString()
  reason?: string;
}
