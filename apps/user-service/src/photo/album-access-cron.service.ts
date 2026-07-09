import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AlbumAccessService } from './album-access.service';

@Injectable()
export class AlbumAccessCronService {
  private readonly logger = new Logger(AlbumAccessCronService.name);

  constructor(private readonly albumAccessService: AlbumAccessService) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleExpiredAccesses() {
    this.logger.log('Running daily cleanup of expired album accesses');
    try {
      const count = await this.albumAccessService.removeExpiredAccesses();
      this.logger.log(`Successfully removed ${count} expired access(es)`);
    } catch (error) {
      this.logger.error('Error removing expired accesses', error);
    }
  }
}
