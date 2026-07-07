import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MICROSERVICE_TOKENS } from '@app/microservices';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { WinksController } from './winks.controller';
import { WinksService } from './winks.service';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [
    DatabaseModule,
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.USER_SERVICE,
        imports: [ConfigModule],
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
      {
        name: MICROSERVICE_TOKENS.NOTIFICATION_SERVICE,
        imports: [ConfigModule],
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
    ]),
  ],
  controllers: [WinksController],
  providers: [WinksService],
  exports: [WinksService],
})
export class WinksModule {}
