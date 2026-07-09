import { UserRole } from '@app/common/enums/user-role.enum';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsEmail()
  @Transform(({ value }) =>
    String(value ?? '')
      .toLowerCase()
      .trim(),
  )
  email!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsNotEmpty()
  @IsString()
  fullName!: string;

  @IsNotEmpty()
  @IsString()
  nickname!: string;

  @IsNotEmpty()
  dateOfBirth!: Date;

  @IsOptional()
  phoneNumber?: string;

  // @IsNotEmpty()
  // gender!: string;

  // @IsOptional()
  // pronouns?: string;

  @IsOptional()
  @IsArray()
  @IsEnum(UserRole, { each: true })
  roles!: UserRole[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
