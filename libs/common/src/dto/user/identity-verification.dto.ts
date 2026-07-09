import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { IdentityVerificationMethod } from '../../enums/identity-verification-method.enum';

export class UpdateIdentityVerificationDto {
  @IsString()
  userId!: string;

  @IsBoolean()
  identityVerified!: boolean;

  @IsOptional()
  @IsEnum(IdentityVerificationMethod)
  identityVerificationMethod?: IdentityVerificationMethod;
}

export class IdentityVerificationResponseDto {
  success!: boolean;
  message!: string;
  identityVerified!: boolean;
  identityVerifiedAt?: Date;
  identityVerificationMethod?: string;
}
