import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

export class DeleteAccountDto {
  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  password!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class AdminDeleteUserDto {
  @IsNotEmpty()
  @IsString()
  reason!: string;

  @IsOptional()
  @IsString()
  adminNotes?: string;
}

export class DeleteAccountResponseDto {
  success!: boolean;
  message!: string;
  deletionLogId!: string;
  deletedAt!: Date;
}

export class CleanupUserDataDto {
  @IsNotEmpty()
  @IsUUID()
  userId!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CleanupUserDataResponseDto {
  userId!: string;
  service!: string;
  itemsDeleted!: {
    [key: string]: number;
  };
  success!: boolean;
  message?: string;
}
