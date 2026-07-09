import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { NotificationType } from './create-notification.dto';

export class NotificationPreferenceDto {
  @IsEnum(NotificationType)
  type!: NotificationType;

  @IsOptional()
  @IsBoolean()
  emailEnabled?: boolean = true;

  @IsOptional()
  @IsBoolean()
  pushEnabled?: boolean = true;

  @IsOptional()
  @IsBoolean()
  socketEnabled?: boolean = true;
}

export class UpdateNotificationPreferencesDto {
  @IsUUID()
  userId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  preferences!: NotificationPreferenceDto[];
}

export class GetNotificationPreferencesDto {
  @IsUUID()
  userId!: string;
}

export class NotificationPreferencesResponseDto {
  id!: string;
  userId!: string;
  type!: NotificationType;
  emailEnabled!: boolean;
  pushEnabled!: boolean;
  socketEnabled!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
