import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { RelationshipTagsController } from './relationship-tags.controller';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'USER_SERVICE',
        transport: Transport.TCP,
        options: {
          host: normalizeLocalhost(process.env.USER_SERVICE_HOST ?? 'localhost'),
          port: parseInt(process.env.USER_SERVICE_PORT ?? '3004', 10),
        },
      },
    ]),
  ],
  controllers: [RelationshipTagsController],
})
export class RelationshipTagsModule {}
