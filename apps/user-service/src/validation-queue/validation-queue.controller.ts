import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ValidationQueueService } from './validation-queue.service';

@Controller()
export class ValidationQueueController {
  private readonly logger = new Logger(ValidationQueueController.name);

  constructor(
    private readonly validationQueueService: ValidationQueueService,
  ) {}

  @MessagePattern({ cmd: 'validation_request' })
  async requestValidation(@Payload() data: { userId: string }) {
    this.logger.log(`Received validation request for user: ${data.userId}`);
    return await this.validationQueueService.requestValidation(data.userId);
  }

  @MessagePattern({ cmd: 'validation_get_status' })
  async getQueueStatus(@Payload() data: { userId: string }) {
    return await this.validationQueueService.getQueueStatus(data.userId);
  }

  @MessagePattern({ cmd: 'validation_get_queue' })
  async getWaitingQueue() {
    return await this.validationQueueService.getWaitingQueue();
  }

  @MessagePattern({ cmd: 'validation_start' })
  async startValidation(
    @Payload() data: { queueId: string; adminId: string },
  ) {
    this.logger.log(
      `Admin ${data.adminId} starting validation for queue ${data.queueId}`,
    );
    return await this.validationQueueService.startValidation(
      data.queueId,
      data.adminId,
    );
  }

  @MessagePattern({ cmd: 'validation_complete' })
  async completeValidation(
    @Payload()
    data: {
      queueId: string;
      adminId: string;
      approved: boolean;
      adminNotes?: string;
    },
  ) {
    this.logger.log(
      `Admin ${data.adminId} completing validation for queue ${data.queueId}`,
    );
    return await this.validationQueueService.completeValidation(
      data.queueId,
      data.adminId,
      data.approved,
      data.adminNotes,
    );
  }

  @MessagePattern({ cmd: 'validation_cancel' })
  async cancelValidation(@Payload() data: { userId: string }) {
    await this.validationQueueService.cancelValidation(data.userId);
    return { success: true };
  }

  @MessagePattern({ cmd: 'validation_set_admin_availability' })
  async setAdminAvailability(
    @Payload() data: { adminId: string; isAvailable: boolean },
  ) {
    return await this.validationQueueService.setAdminAvailability(
      data.adminId,
      data.isAvailable,
    );
  }

  @MessagePattern({ cmd: 'validation_get_admin_availability' })
  async getAdminAvailability(@Payload() data: { adminId: string }) {
    return await this.validationQueueService.getAdminAvailability(
      data.adminId,
    );
  }

  @MessagePattern({ cmd: 'validation_check_admin_available' })
  async isAdminAvailable(@Payload() data: { adminId: string }) {
    const isAvailable =
      await this.validationQueueService.isAdminAvailable(data.adminId);
    return { isAvailable };
  }

  @MessagePattern({ cmd: 'validation_get_stats' })
  async getQueueStats() {
    return await this.validationQueueService.getQueueStats();
  }
}
