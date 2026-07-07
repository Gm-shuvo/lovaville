import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateProfileReportDto {
  @IsUUID()
  @IsNotEmpty()
  reportedUserId!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Reason must be at least 10 characters' })
  @MaxLength(1000, { message: 'Reason must not exceed 1000 characters' })
  reason!: string;
}

export class ProcessProfileReportDto {
  @IsEnum(['APPROVED', 'REJECTED'], {
    message: 'Action must be either APPROVED or REJECTED',
  })
  action!: 'APPROVED' | 'REJECTED';

  @IsString()
  @IsOptional()
  @MaxLength(500, {
    message: 'Rejection reason must not exceed 500 characters',
  })
  rejectionReason?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000, { message: 'Admin notes must not exceed 1000 characters' })
  adminNotes?: string;
}

export class GetProfileReportsDto {
  @IsEnum(['PENDING', 'APPROVED', 'REJECTED', 'ALL'], {
    message: 'Invalid status filter',
  })
  @IsOptional()
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL' = 'PENDING';

  @IsString()
  @IsOptional()
  @Type(() => String)
  page?: string = '1';

  @IsString()
  @IsOptional()
  @Type(() => String)
  limit?: string = '10';
}

type ProfileReportWithRelations = {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reason: string;
  status: string;
  adminId: string | null;
  adminNotes: string | null;
  rejectionReason: string | null;
  processedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  reporter?: {
    id: string;
    fullName: string;
    nickname: string;
    email: string;
  } | null;
  reportedUser?: {
    id: string;
    fullName: string;
    nickname: string;
    email: string;
  } | null;
  admin?: {
    id: string;
    fullName: string;
    nickname: string;
  } | null;
};

export class ProfileReportResponseDto {
  id!: string;
  reporterId!: string;
  reportedUserId!: string;
  reason!: string;
  status!: string;
  adminId?: string;
  adminNotes?: string;
  rejectionReason?: string;
  processedAt?: Date;
  createdAt!: Date;
  updatedAt!: Date;

  reporter?: {
    id: string;
    fullName: string;
    nickname: string;
    email: string;
  };
  reportedUser?: {
    id: string;
    fullName: string;
    nickname: string;
    email: string;
  };
  admin?: {
    id: string;
    fullName: string;
    nickname: string;
  };

  static fromReport(report: ProfileReportWithRelations): ProfileReportResponseDto {
    return {
      id: report.id,
      reporterId: report.reporterId,
      reportedUserId: report.reportedUserId,
      reason: report.reason,
      status: report.status,
      adminId: report.adminId ?? undefined,
      adminNotes: report.adminNotes ?? undefined,
      rejectionReason: report.rejectionReason ?? undefined,
      processedAt: report.processedAt ?? undefined,
      createdAt: report.createdAt,
      updatedAt: report.updatedAt,
      reporter: report.reporter
        ? {
            id: report.reporter.id,
            fullName: report.reporter.fullName,
            nickname: report.reporter.nickname,
            email: report.reporter.email,
          }
        : undefined,
      reportedUser: report.reportedUser
        ? {
            id: report.reportedUser.id,
            fullName: report.reportedUser.fullName,
            nickname: report.reportedUser.nickname,
            email: report.reportedUser.email,
          }
        : undefined,
      admin: report.admin
        ? {
            id: report.admin.id,
            fullName: report.admin.fullName,
            nickname: report.admin.nickname,
          }
        : undefined,
    };
  }
}

export class ProfileReportListDto {
  data!: ProfileReportResponseDto[];
  meta!: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
