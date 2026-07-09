import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { MessagingController } from './messaging.controller';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'SOCIAL_SERVICE',
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('SOCIAL_SERVICE_HOST', 'localhost'),
            ),
            port: configService.get<number>('SOCIAL_SERVICE_PORT', 3006),
          },
        }),
      },
    ]),
  ],
  controllers: [MessagingController],
})
export class MessagingModule {}
