import { Module } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { BlacklistedTokensService } from './blacklisted-tokens.service';

@Module({
  controllers: [],
  providers: [BlacklistedTokensService, PrismaService],
  exports: [BlacklistedTokensService],
})
export class BlacklistedTokensModule {}
