import { IsArray, IsBoolean, IsOptional, IsUUID } from 'class-validator';

export class MarkNotificationReadDto {
  @IsUUID()
  notificationId!: string;

  @IsOptional()
  @IsBoolean()
  isRead?: boolean = true;
}

export class BulkMarkReadDto {
  @IsArray()
  @IsUUID(undefined, { each: true })
  notificationIds!: string[];

  @IsOptional()
  @IsBoolean()
  isRead?: boolean = true;
}

export class MarkAllReadDto {
  @IsUUID()
  userId!: string;
}
