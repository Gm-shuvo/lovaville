import { Module } from '@nestjs/common';
import { ValidationQueueController } from './validation-queue.controller';
import { ValidationQueueService } from './validation-queue.service';
import { WherebyModule } from '../whereby/whereby.module';
import { PrismaService } from '../database/prisma.service';

@Module({
  imports: [WherebyModule],
  controllers: [ValidationQueueController],
  providers: [ValidationQueueService, PrismaService],
  exports: [ValidationQueueService],
})
export class ValidationQueueModule {}
