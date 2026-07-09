import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CleanupService } from './cleanup.service';

@Controller()
export class CleanupController {
  constructor(private readonly cleanupService: CleanupService) {}

  @MessagePattern({ cmd: 'notification_cleanup_user_data' })
  async cleanupUserData(@Payload() payload: { userId: string }) {
    return await this.cleanupService.cleanupUserData(payload.userId);
  }
}
