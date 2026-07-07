import { Module } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CleanupController } from './cleanup.controller';
import { CleanupService } from './cleanup.service';

@Module({
  controllers: [CleanupController],
  providers: [CleanupService, PrismaService],
  exports: [CleanupService],
})
export class CleanupModule {}
