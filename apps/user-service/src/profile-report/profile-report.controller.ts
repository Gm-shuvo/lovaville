import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  CreateProfileReportDto,
  GetProfileReportsDto,
  ProcessProfileReportDto,
} from '@app/common';
import { ProfileReportService } from './profile-report.service';
import { PROFILE_REPORT_PATTERNS } from '@app/microservices/patterns/users.patterns';

@Controller()
export class ProfileReportController {
  constructor(private readonly profileReportService: ProfileReportService) {}

  @MessagePattern(PROFILE_REPORT_PATTERNS.REPORT_CREATE)
  async createReport(
    @Payload() data: { reporterId: string; dto: CreateProfileReportDto },
  ) {
    return this.profileReportService.createReport(data.reporterId, data.dto);
  }

  @MessagePattern(PROFILE_REPORT_PATTERNS.REPORT_GET_ALL)
  async getAllReports(@Payload() dto: GetProfileReportsDto) {
    return this.profileReportService.getAllReports(dto);
  }

  @MessagePattern(PROFILE_REPORT_PATTERNS.REPORT_GET_BY_ID)
  async getReportById(@Payload() data: { reportId: string }) {
    return this.profileReportService.getReportById(data.reportId);
  }

  @MessagePattern(PROFILE_REPORT_PATTERNS.REPORT_PROCESS)
  async processReport(
    @Payload()
    data: {
      reportId: string;
      adminId: string;
      dto: ProcessProfileReportDto;
    },
  ) {
    return this.profileReportService.processReport(
      data.reportId,
      data.adminId,
      data.dto,
    );
  }

  @MessagePattern(PROFILE_REPORT_PATTERNS.REPORT_GET_PENDING_COUNT)
  async getPendingCount() {
    return this.profileReportService.getPendingCount();
  }

  @MessagePattern(PROFILE_REPORT_PATTERNS.REPORT_HAS_REPORTED)
  async hasReportedUser(
    @Payload() data: { reporterId: string; reportedUserId: string },
  ) {
    return this.profileReportService.hasReportedUser(
      data.reporterId,
      data.reportedUserId,
    );
  }
}
