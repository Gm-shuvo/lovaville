import {
  Body,
  Controller,
  Get,
  Inject,
  Logger,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  CompleteValidationDto,
  SetAdminAvailabilityDto,
  ValidationQueueResponseDto,
  ValidationQueueStatsDto,
} from '@app/common/dto';
import { UserRole } from '@app/common';
import {
  MICROSERVICE_TOKENS,
  VALIDATION_QUEUE_PATTERNS,
} from '@app/microservices';
import { MicroserviceClient } from '@app/common/utils/microservice-client.util';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { RequireRoles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('validation')
export class ValidationController {
  private readonly logger = new Logger(ValidationController.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
  ) {}

  @Post('request')
  @UseGuards(JwtGuard)
  async requestValidation(@CurrentUser('sub') userId: string) {
    this.logger.log(`User ${userId} requesting validation`);

    return await this.microserviceClient.sendAndWrap<ValidationQueueResponseDto>(
      this.userService,
      VALIDATION_QUEUE_PATTERNS.VALIDATION_REQUEST,
      { userId },
      { operation: 'request validation' },
    );
  }

  @Get('status')
  @UseGuards(JwtGuard)
  async getQueueStatus(@CurrentUser('sub') userId: string) {
    return await this.microserviceClient.sendAndWrap<ValidationQueueResponseDto>(
      this.userService,
      VALIDATION_QUEUE_PATTERNS.VALIDATION_GET_STATUS,
      { userId },
      { operation: 'get queue status' },
    );
  }

  @Post('cancel')
  @UseGuards(JwtGuard)
  async cancelValidation(@CurrentUser('sub') userId: string) {
    this.logger.log(`User ${userId} cancelling validation request`);

    return await this.microserviceClient.sendAndWrap(
      this.userService,
      VALIDATION_QUEUE_PATTERNS.VALIDATION_CANCEL,
      { userId },
      { operation: 'cancel validation' },
    );
  }

  @Get('admin/queue')
  @RequireRoles(UserRole.ADMIN)
  async getWaitingQueue() {
    return await this.microserviceClient.sendAndWrap<
      ValidationQueueResponseDto[]
    >(
      this.userService,
      VALIDATION_QUEUE_PATTERNS.VALIDATION_GET_QUEUE,
      {},
      { operation: 'get waiting queue' },
    );
  }

  @Post('admin/start/:queueId')
  @RequireRoles(UserRole.ADMIN)
  async startValidation(
    @Param('queueId') queueId: string,
    @CurrentUser('sub') adminId: string,
  ) {
    this.logger.log(`Admin ${adminId} starting validation for ${queueId}`);

    return await this.microserviceClient.sendAndWrap<ValidationQueueResponseDto>(
      this.userService,
      VALIDATION_QUEUE_PATTERNS.VALIDATION_START,
      { queueId, adminId },
      { operation: 'start validation' },
    );
  }

  @Post('admin/complete/:queueId')
  @RequireRoles(UserRole.ADMIN)
  async completeValidation(
    @Param('queueId') queueId: string,
    @Body() completeDto: Omit<CompleteValidationDto, 'queueId' | 'adminId'>,
    @CurrentUser('sub') adminId: string,
  ) {
    this.logger.log(
      `Admin ${adminId} completing validation for ${queueId}: ${completeDto.approved ? 'APPROVED' : 'REJECTED'}`,
    );

    return await this.microserviceClient.sendAndWrap<ValidationQueueResponseDto>(
      this.userService,
      VALIDATION_QUEUE_PATTERNS.VALIDATION_COMPLETE,
      {
        queueId,
        adminId,
        approved: completeDto.approved,
        adminNotes: completeDto.adminNotes,
      },
      { operation: 'complete validation' },
    );
  }

  @Patch('admin/availability')
  @RequireRoles(UserRole.ADMIN)
  async setAdminAvailability(
    @Body() availabilityDto: Omit<SetAdminAvailabilityDto, 'adminId'>,
    @CurrentUser('sub') adminId: string,
  ) {
    this.logger.log(
      `Setting admin ${adminId} availability to ${availabilityDto.isAvailable}`,
    );

    return await this.microserviceClient.sendAndWrap(
      this.userService,
      VALIDATION_QUEUE_PATTERNS.VALIDATION_SET_ADMIN_AVAILABILITY,
      {
        adminId,
        isAvailable: availabilityDto.isAvailable,
      },
      { operation: 'set admin availability' },
    );
  }

  @Get('admin/availability')
  @RequireRoles(UserRole.ADMIN)
  async getAdminAvailability(@CurrentUser('sub') adminId: string) {
    return await this.microserviceClient.sendAndWrap(
      this.userService,
      VALIDATION_QUEUE_PATTERNS.VALIDATION_GET_ADMIN_AVAILABILITY,
      { adminId },
      { operation: 'get admin availability' },
    );
  }

  @Get('admin/available')
  @UseGuards(JwtGuard)
  async isAdminAvailable() {
    return await this.microserviceClient.sendAndWrap<{ isAvailable: boolean }>(
      this.userService,
      VALIDATION_QUEUE_PATTERNS.VALIDATION_CHECK_ADMIN_AVAILABLE,
      { adminId: 'default' },
      { operation: 'check admin available' },
    );
  }

  @Get('admin/stats')
  @RequireRoles(UserRole.ADMIN)
  async getQueueStats() {
    return await this.microserviceClient.sendAndWrap<ValidationQueueStatsDto>(
      this.userService,
      VALIDATION_QUEUE_PATTERNS.VALIDATION_GET_STATS,
      {},
      { operation: 'get queue stats' },
    );
  }
}
