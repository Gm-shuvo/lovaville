import { IsOptional, IsString } from 'class-validator';

export class BlacklistUserTokensDto {
  @IsString()
  userId: string;

  @IsOptional()
  @IsString()
  reason?: string;
}
