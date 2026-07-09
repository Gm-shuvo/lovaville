import { Module } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { RefreshTokensService } from './refresh-tokens.service';

@Module({
  controllers: [],
  providers: [RefreshTokensService, PrismaService],
  exports: [RefreshTokensService],
})
export class RefreshTokensModule {}
