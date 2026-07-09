import { MICROSERVICE_TOKENS } from '@app/microservices';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { ProfilesController } from './profiles.controller';

/**
 * Profiles Module for API Gateway
 *
 * This module provides HTTP endpoints that forward requests to the User microservice profile patterns.
 * It registers the USER_SERVICE client for microservice communication.
 */
@Module({
  imports: [
    ClientsModule.registerAsync([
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
  controllers: [ProfilesController],
})
export class ProfilesModule {}
