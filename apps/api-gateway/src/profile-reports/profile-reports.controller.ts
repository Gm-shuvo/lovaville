import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  CreateProfileReportDto,
  GetProfileReportsDto,
  MicroserviceClient,
  ProcessProfileReportDto,
  UserRole,
} from '@app/common';
import { PROFILE_REPORT_PATTERNS } from '@app/microservices/patterns/users.patterns';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequiresAuth } from '../auth/decorators/requiresAuth.decorator';
import { RequireRoles } from '../auth/decorators/roles.decorator';

@Controller('profile-reports')
export class ProfileReportsController {
  private readonly client = new MicroserviceClient();

  constructor(@Inject('USER_SERVICE') private userServiceClient: ClientProxy) {}

  @Post()
  @RequiresAuth()
  async createReport(
    @CurrentUser('sub') reporterId: string,
    @Body() dto: CreateProfileReportDto,
  ) {
    return this.client.sendAndWrap(
      this.userServiceClient,
      PROFILE_REPORT_PATTERNS.REPORT_CREATE,
      { reporterId, dto },
      { operation: 'create profile report' },
    );
  }

  @Get()
  @RequiresAuth()
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async getAllReports(@Query() dto: GetProfileReportsDto) {
    return this.client.sendAndWrap(
      this.userServiceClient,
      PROFILE_REPORT_PATTERNS.REPORT_GET_ALL,
      dto,
      { operation: 'get all profile reports' },
    );
  }

  @Get('pending/count')
  @RequiresAuth()
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async getPendingCount() {
    return this.client.sendAndWrap(
      this.userServiceClient,
      PROFILE_REPORT_PATTERNS.REPORT_GET_PENDING_COUNT,
      {},
      { operation: 'get pending reports count' },
    );
  }

  @Get('has-reported/:reportedUserId')
  @RequiresAuth()
  async hasReportedUser(
    @CurrentUser('sub') reporterId: string,
    @Param('reportedUserId') reportedUserId: string,
  ) {
    return this.client.sendAndWrap(
      this.userServiceClient,
      PROFILE_REPORT_PATTERNS.REPORT_HAS_REPORTED,
      { reporterId, reportedUserId },
      { operation: 'check if user has reported' },
    );
  }

  @Get(':id')
  @RequiresAuth()
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async getReportById(@Param('id') reportId: string) {
    return this.client.sendAndWrap(
      this.userServiceClient,
      PROFILE_REPORT_PATTERNS.REPORT_GET_BY_ID,
      { reportId },
      { operation: 'get profile report by id' },
    );
  }

  @Post(':id/process')
  @RequiresAuth()
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async processReport(
    @Param('id') reportId: string,
    @CurrentUser('sub') adminId: string,
    @Body() dto: ProcessProfileReportDto,
  ) {
    return this.client.sendAndWrap(
      this.userServiceClient,
      PROFILE_REPORT_PATTERNS.REPORT_PROCESS,
      { reportId, adminId, dto },
      { operation: 'process profile report' },
    );
  }
}
