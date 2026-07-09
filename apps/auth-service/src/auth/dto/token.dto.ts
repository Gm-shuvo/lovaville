import { IsString } from 'class-validator';

export class RefreshTokenDto {
  @IsString()
  refreshToken: string;
}

export class TokenDto {
  @IsString()
  accessToken: string;
}
