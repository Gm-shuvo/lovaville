import { MICROSERVICE_TOKENS } from '@app/microservices';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { normalizeLocalhost } from '../config/normalize-host.util';
import { RedisModule } from '../redis/redis.module';
import { UserPresenceService } from './user-presence.service';

/**
 * Presence Module - Step 11 Implementation
 *
 * This module provides advanced user presence tracking:
 * - UserPresenceService for comprehensive presence management
 * - Integration with Redis for persistence and scaling
 * - Friend-based presence notifications
 * - Activity status tracking
 */
@Module({
  imports: [
    RedisModule,
    // Microservice clients for social and user services
    ClientsModule.registerAsync([
      {
        name: MICROSERVICE_TOKENS.SOCIAL_SERVICE,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('socket.microservices.social.host') ??
                'localhost',
            ),
            port:
              configService.get<number>('socket.microservices.social.port') ??
              3006,
          },
        }),
        inject: [ConfigService],
      },
      {
        name: MICROSERVICE_TOKENS.USER_SERVICE,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: normalizeLocalhost(
              configService.get<string>('socket.microservices.user.host') ??
                'localhost',
            ),
            port:
              configService.get<number>('socket.microservices.user.port') ??
              4004,
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  providers: [UserPresenceService],
  exports: [UserPresenceService],
})
export class PresenceModule {}
