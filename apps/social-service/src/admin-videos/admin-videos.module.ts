import { Module } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AdminVideosController } from './admin-videos.controller';
import { AdminVideosService } from './admin-videos.service';

@Module({
  controllers: [AdminVideosController],
  providers: [AdminVideosService, PrismaService],
  exports: [AdminVideosService],
})
export class AdminVideosModule {}
