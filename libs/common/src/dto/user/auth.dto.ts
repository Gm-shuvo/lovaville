import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { UserRole } from '../../enums/user-role.enum';

export class LoginDto {
  @IsEmail()
  @Transform(({ value }) =>
    String(value ?? '')
      .toLowerCase()
      .trim(),
  )
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

export class RegisterDto {
  @IsEmail()
  @Transform(({ value }) =>
    String(value ?? '')
      .toLowerCase()
      .trim(),
  )
  email!: string;

  @IsNotEmpty()
  @IsString()
  fullName!: string;

  @IsNotEmpty()
  @IsString()
  nickname!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsNotEmpty()
  dateOfBirth!: Date;

  @IsOptional()
  phoneNumber?: string;

  @IsNotEmpty()
  @IsString()
  password!: string;

  @IsNotEmpty()
  @IsString()
  confirmPassword!: string;

  @IsNotEmpty()
  // gender!: string;
  @IsOptional()
  // pronouns?: string;
  @IsOptional()
  @IsArray()
  @IsEnum(UserRole, { each: true })
  roles!: UserRole[];

  @IsOptional()
  @IsBoolean()
  isActive!: boolean;
}

export class RefreshTokenRequestDto {
  @IsString()
  refreshToken!: string;
}

export class LogoutRequestDto {
  @IsString()
  refreshToken!: string;

  @IsOptional()
  @IsString()
  sessionToken?: string;
}

export class EmergencyRevokeDto {
  @IsString()
  userId!: string;

  @IsString()
  reason!: string;
}

export class LoginResponseDto {
  accessToken!: string;
  refreshToken!: string;
  sessionToken!: string;
  expiresIn!: number;
}
