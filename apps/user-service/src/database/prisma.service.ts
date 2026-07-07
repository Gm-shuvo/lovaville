import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '../generated/prisma';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
    console.log('YEYYY! Prisma connected');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    console.log('BYE BYE! Prisma disconnected');
  }
}
