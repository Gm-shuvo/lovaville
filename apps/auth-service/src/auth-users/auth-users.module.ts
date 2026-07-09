import { Module } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AuthUsersService } from './auth-users.service';

@Module({
  providers: [AuthUsersService, PrismaService],
  exports: [AuthUsersService],
})
export class AuthUsersModule {}
