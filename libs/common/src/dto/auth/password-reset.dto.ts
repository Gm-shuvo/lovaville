import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

/**
 * DTO for requesting a password reset
 */
export class ForgotPasswordDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;
}

/**
 * DTO for verifying and resetting password
 */
export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @IsNotEmpty()
  newPassword: string;

  @IsString()
  @IsNotEmpty()
  confirmPassword: string;
}

/**
 * Response DTO for password reset request
 */
export class ForgotPasswordResponseDto {
  success: boolean;
  message: string;
}

/**
 * Response DTO for password reset completion
 */
export class ResetPasswordResponseDto {
  success: boolean;
  message: string;
}
