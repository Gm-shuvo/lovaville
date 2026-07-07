import { MICROSERVICE_TOKENS } from '@app/microservices';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.NOTIFICATION_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('NOTIFICATION_SERVICE_HOST', 'localhost'),
            ),
            port: configService.get<number>('NOTIFICATION_SERVICE_PORT', 3008),
          },
        }),
        inject: [ConfigService],
      },
      {
        name: MICROSERVICE_TOKENS.USER_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('USER_SERVICE_HOST', 'localhost'),
            ),
            port: configService.get<number>('USER_SERVICE_PORT', 3004),
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [NotificationsController],
})
export class NotificationsModule {}
