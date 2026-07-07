import { Module } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { SessionsService } from './sessions.service';

@Module({
  controllers: [],
  providers: [SessionsService, PrismaService],
  exports: [SessionsService],
})
export class SessionsModule {}
