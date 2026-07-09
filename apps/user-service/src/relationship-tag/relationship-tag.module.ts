import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { RelationshipTagController } from './relationship-tag.controller';
import { RelationshipTagService } from './relationship-tag.service';
import { PrismaService } from '../database/prisma.service';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'NOTIFICATION_SERVICE',
        transport: Transport.TCP,
        options: {
          host: process.env.NOTIFICATION_SERVICE_HOST ?? 'localhost',
          port: parseInt(process.env.NOTIFICATION_SERVICE_PORT ?? '3008', 10),
        },
      },
    ]),
  ],
  controllers: [RelationshipTagController],
  providers: [RelationshipTagService, PrismaService],
  exports: [RelationshipTagService],
})
export class RelationshipTagModule {}
