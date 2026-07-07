import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  CreateProfileReportDto,
  GetProfileReportsDto,
  MicroserviceClient,
  NotificationType,
  ProcessProfileReportDto,
  ProfileReportListDto,
  ProfileReportResponseDto,
} from '@app/common';
import { NOTIFICATION_PATTERNS } from '@app/microservices';
import { PrismaService } from '../database/prisma.service';
import { PaymentService } from '../payment/payment.service';

@Injectable()
export class ProfileReportService {
  private readonly logger = new Logger(ProfileReportService.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentService: PaymentService,
    @Inject('NOTIFICATION_SERVICE') private notificationClient: ClientProxy,
  ) {}

  async createReport(
    reporterId: string,
    dto: CreateProfileReportDto,
  ): Promise<ProfileReportResponseDto> {
    this.logger.log(`User ${reporterId} reporting user ${dto.reportedUserId}`);

    if (reporterId === dto.reportedUserId) {
      throw new ConflictException('You cannot report yourself');
    }

    const existingReport = await this.prisma.profileReport.findUnique({
      where: {
        reporterId_reportedUserId: {
          reporterId,
          reportedUserId: dto.reportedUserId,
        },
      },
    });

    if (existingReport) {
      throw new ConflictException('You have already reported this user');
    }

    const reportedUserExists = await this.prisma.user.findUnique({
      where: { id: dto.reportedUserId },
    });

    if (!reportedUserExists) {
      throw new NotFoundException('Reported user not found');
    }

    const report = await this.prisma.profileReport.create({
      data: {
        reporterId,
        reportedUserId: dto.reportedUserId,
        reason: dto.reason,
      },
      include: {
        reporter: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
            email: true,
          },
        },
        reportedUser: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
            email: true,
          },
        },
      },
    });

    try {
      await this.microserviceClient.sendSafe(
        this.notificationClient,
        { cmd: 'CREATE_ADMIN_NOTIFICATION' },
        {
          type: 'PROFILE_REPORT_PENDING',
          entityId: report.id,
          message: `New profile report from ${report.reporter.fullName}`,
        },
        { operation: 'notify admins of pending report' },
      );
    } catch {
      this.logger.warn('Failed to send admin notification');
    }

    return ProfileReportResponseDto.fromReport(report);
  }

  async getAllReports(
    dto: GetProfileReportsDto,
  ): Promise<ProfileReportListDto> {
    const page = parseInt(dto.page ?? '1', 10);
    const limit = parseInt(dto.limit ?? '10', 10);
    const skip = (page - 1) * limit;

    const where =
      dto.status === 'ALL' || !dto.status ? {} : { status: dto.status };

    const [reports, total] = await Promise.all([
      this.prisma.profileReport.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          reporter: {
            select: {
              id: true,
              fullName: true,
              nickname: true,
              email: true,
            },
          },
          reportedUser: {
            select: {
              id: true,
              fullName: true,
              nickname: true,
              email: true,
            },
          },
          admin: {
            select: {
              id: true,
              fullName: true,
              nickname: true,
            },
          },
        },
      }),
      this.prisma.profileReport.count({ where }),
    ]);

    return {
      data: reports.map(report => ProfileReportResponseDto.fromReport(report)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getReportById(reportId: string): Promise<ProfileReportResponseDto> {
    const report = await this.prisma.profileReport.findUnique({
      where: { id: reportId },
      include: {
        reporter: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
            email: true,
          },
        },
        reportedUser: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
            email: true,
          },
        },
        admin: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
          },
        },
      },
    });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    return ProfileReportResponseDto.fromReport(report);
  }

  async processReport(
    reportId: string,
    adminId: string,
    dto: ProcessProfileReportDto,
  ): Promise<ProfileReportResponseDto> {
    this.logger.log(
      `Admin ${adminId} processing report ${reportId} with action ${dto.action}`,
    );

    const report = await this.prisma.profileReport.findUnique({
      where: { id: reportId },
      include: {
        reporter: true,
        reportedUser: true,
      },
    });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    if (report.status !== 'PENDING') {
      throw new ConflictException('Report has already been processed');
    }

    if (dto.action === 'APPROVED') {
      try {
        await this.paymentService.cancelSubscription(report.reportedUserId);
        this.logger.log(
          `Cancelled subscription for user ${report.reportedUserId}`,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to cancel subscription for user ${report.reportedUserId}: ${error.message}`,
        );
      }

      await this.prisma.user.update({
        where: { id: report.reportedUserId },
        data: { status: 'DELETED', isActive: false },
      });

      this.logger.log(
        `User ${report.reportedUserId} account deleted due to approved report`,
      );
    }

    const updatedReport = await this.prisma.profileReport.update({
      where: { id: reportId },
      data: {
        status: dto.action,
        adminId,
        rejectionReason: dto.rejectionReason,
        adminNotes: dto.adminNotes,
        processedAt: new Date(),
      },
      include: {
        reporter: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
            email: true,
          },
        },
        reportedUser: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
            email: true,
          },
        },
        admin: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
          },
        },
      },
    });

    try {
      await this.microserviceClient.sendSafe(
        this.notificationClient,
        NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
        {
          userId: report.reporterId,
          type:
            dto.action === 'APPROVED'
              ? NotificationType.PROFILE_REPORT_APPROVED
              : NotificationType.PROFILE_REPORT_REJECTED,
          title:
            dto.action === 'APPROVED' ? 'Report Approved' : 'Report Rejected',
          message:
            dto.action === 'APPROVED'
              ? 'Your report has been reviewed and appropriate action has been taken'
              : `Your report has been rejected. ${dto.rejectionReason ?? ''}`,
          sourceType: 'profile_report',
          sourceId: report.id,
        },
        { operation: 'notify reporter of decision' },
      );
    } catch {
      this.logger.warn('Failed to send reporter notification');
    }

    return ProfileReportResponseDto.fromReport(updatedReport);
  }

  async getPendingCount(): Promise<number> {
    return this.prisma.profileReport.count({
      where: { status: 'PENDING' },
    });
  }

  async hasReportedUser(
    reporterId: string,
    reportedUserId: string,
  ): Promise<boolean> {
    const report = await this.prisma.profileReport.findUnique({
      where: {
        reporterId_reportedUserId: {
          reporterId,
          reportedUserId,
        },
      },
    });

    return !!report;
  }
}
