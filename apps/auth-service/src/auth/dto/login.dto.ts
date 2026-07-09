import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsOptional()
  deviceId: string;

  @IsString()
  @IsOptional()
  ipAddress: string;

  @IsString()
  @IsOptional()
  userAgent: string;
}
