import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class VerifyEmailDto {
  @IsString()
  @IsNotEmpty()
  token!: string;
}

export class ResendVerificationEmailDto {
  @IsEmail()
  @IsNotEmpty()
  email!: string;
}

export class VerifyEmailResponseDto {
  success!: boolean;
  message!: string;
  redirectUrl?: string;
}
