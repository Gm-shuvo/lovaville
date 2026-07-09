import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { UserRole } from '../../enums/user-role.enum';

/**
 * DTO for updating a user via API Gateway
 * This will be validated and then forwarded to the user microservice
 */
export class UpdateUserRequestDto {
  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email?: string;

  @IsOptional()
  @IsString({ message: 'Full name must be a string' })
  fullName?: string;

  @IsOptional()
  @IsString({ message: 'Nickname must be a string' })
  nickname?: string;

  @IsOptional()
  @IsEnum(UserRole, { each: true, message: 'Invalid user role' })
  roles?: UserRole[];

  @IsOptional()
  @IsBoolean({ message: 'isActive must be a boolean' })
  isActive?: boolean;
}
