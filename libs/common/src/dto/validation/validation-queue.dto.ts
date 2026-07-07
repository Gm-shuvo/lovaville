import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator';

export enum ValidationQueueStatus {
  WAITING = 'WAITING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export class RequestValidationDto {
  @IsUUID()
  userId: string;
}

export class GetQueueStatusDto {
  @IsUUID()
  userId: string;
}

export class StartValidationDto {
  @IsUUID()
  queueId: string;

  @IsUUID()
  adminId: string;
}

export class CompleteValidationDto {
  @IsUUID()
  queueId: string;

  @IsUUID()
  adminId: string;

  @IsBoolean()
  approved: boolean;

  @IsOptional()
  @IsString()
  adminNotes?: string;
}

export class CancelValidationDto {
  @IsUUID()
  userId: string;
}

export class SetAdminAvailabilityDto {
  @IsUUID()
  adminId: string;

  @IsBoolean()
  isAvailable: boolean;
}

export class GetAdminAvailabilityDto {
  @IsUUID()
  adminId: string;
}

export class ValidationQueueResponseDto {
  id: string;
  userId: string;
  status: ValidationQueueStatus;
  position?: number;
  estimatedWaitTime?: number;
  wherebyRoomUrl?: string;
  wherebyHostUrl?: string;
  requestedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  user?: {
    fullName: string;
    nickname: string;
    slug: string;
    profilePictureUrl?: string;
  };
}

export class AdminAvailabilityResponseDto {
  id: string;
  adminId: string;
  isAvailable: boolean;
  updatedAt: Date;
}

export class ValidationQueueStatsDto {
  waiting: number;
  inProgress: number;
  completedToday: number;
  estimatedWaitTime: number; // in minutes
}
