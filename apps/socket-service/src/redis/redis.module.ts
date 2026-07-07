import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { RedisService } from './redis.service';

/**
 * Redis Module - Step 10 Implementation
 *
 * This module provides Redis connectivity for:
 * - User presence tracking
 * - Socket.IO adapter (for scaling)
 * - Caching and session storage
 * - Real-time data synchronization
 */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: (configService: ConfigService): Redis => {
        const redisConfig = {
          host: configService.get<string>('socket.redis.host') ?? 'localhost',
          port: configService.get<number>('socket.redis.port') ?? 6379,
          password:
            configService.get<string>('socket.redis.password') ?? undefined,
          retryDelayOnFailover: 100,
          maxRetriesPerRequest: 3,
          lazyConnect: true,
          keepAlive: 30000,
          connectTimeout: 10000,
          commandTimeout: 5000,
        };

        console.log('🔧 Redis Configuration:');
        console.log(`  Host: ${redisConfig.host}`);
        console.log(`  Port: ${redisConfig.port}`);
        console.log(
          `  Password: ${redisConfig.password ? '✅ Set' : '❌ Not set'}`,
        );

        const redis = new Redis(redisConfig);

        // Connection event listeners
        redis.on('connect', () => {
          console.log('✅ Redis connected successfully');
        });

        redis.on('ready', () => {
          console.log('🚀 Redis ready for operations');
        });

        redis.on('error', (error: Error) => {
          console.error('❌ Redis connection error:', error.message);
        });

        redis.on('close', () => {
          console.log('📤 Redis connection closed');
        });

        redis.on('reconnecting', (delay: number) => {
          console.log(`🔄 Redis reconnecting in ${delay}ms...`);
        });

        return redis;
      },
      inject: [ConfigService],
    },
    RedisService,
  ],
  exports: ['REDIS_CLIENT', RedisService],
})
export class RedisModule {}
