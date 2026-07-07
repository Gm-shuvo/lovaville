import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  SendWinkDto,
  WinkCheckResponseDto,
  WinkResponseDto,
  WinksListResponseDto,
} from '@app/common';
import { SOCIAL_PATTERNS } from '@app/microservices';
import { WinksService } from './winks.service';

@Controller()
export class WinksController {
  constructor(private readonly winksService: WinksService) {}

  @MessagePattern(SOCIAL_PATTERNS.WINK_SEND)
  async sendWink(
    @Payload() data: { fromUserId: string; sendWinkDto: SendWinkDto },
  ): Promise<WinkResponseDto> {
    return this.winksService.sendWink(data.fromUserId, data.sendWinkDto);
  }

  @MessagePattern(SOCIAL_PATTERNS.WINK_DELETE)
  async deleteWink(
    @Payload() data: { winkId: string; userId: string },
  ): Promise<{ success: boolean }> {
    await this.winksService.deleteWink(data.winkId, data.userId);
    return { success: true };
  }

  @MessagePattern(SOCIAL_PATTERNS.WINKS_GET_RECEIVED)
  async getReceivedWinks(
    @Payload() data: { userId: string },
  ): Promise<WinksListResponseDto> {
    return this.winksService.getReceivedWinks(data.userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.WINKS_GET_SENT)
  async getSentWinks(
    @Payload() data: { userId: string },
  ): Promise<WinksListResponseDto> {
    return this.winksService.getSentWinks(data.userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.WINK_MARK_READ)
  async markAsRead(
    @Payload() data: { winkId: string; userId: string },
  ): Promise<WinkResponseDto> {
    return this.winksService.markAsRead(data.winkId, data.userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.WINK_CHECK_EXISTS)
  async checkWinkExists(
    @Payload() data: { fromUserId: string; toUserId: string },
  ): Promise<WinkCheckResponseDto> {
    return this.winksService.checkWinkExists(data.fromUserId, data.toUserId);
  }
}
