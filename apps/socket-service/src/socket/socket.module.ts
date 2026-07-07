import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { SocketJwtGuard } from '../auth/socket-jwt.guard';
import { PresenceModule } from '../presence/presence.module';
import { RedisModule } from '../redis/redis.module';
import { NotificationHandler } from './handlers/notification.handler';
import { NotificationController } from './notification.controller';
import { SocketGateway } from './socket.gateway';

/**
 * Socket Module - Step 11 Integration
 *
 * This module encapsulates all socket-related functionality including:
 * - WebSocket gateway with Redis scaling support
 * - JWT authentication guard
 * - Advanced user presence tracking
 * - Redis integration for user presence and caching
 * - Socket.IO Redis adapter configuration
 * - TCP microservice controller for notification delivery
 * - Feature-based socket handlers for clean architecture
 */
@Module({
  imports: [
    // JWT module for socket authentication
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('socket.jwt.secret'),
        signOptions: {
          expiresIn: configService.get('socket.jwt.expiresIn'),
        },
      }),
      inject: [ConfigService],
    }),
    // Redis module for scaling and presence tracking
    RedisModule,
    // Presence module for advanced user presence features
    PresenceModule,
  ],
  controllers: [NotificationController],
  providers: [SocketGateway, SocketJwtGuard, NotificationHandler],
  exports: [SocketGateway, SocketJwtGuard, NotificationHandler],
})
export class SocketModule {}
