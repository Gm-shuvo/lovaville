import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

/**
 * Redis Service - Step 10 Implementation
 *
 * This service provides high-level Redis operations for:
 * - User presence tracking (online/offline status)
 * - Socket session management
 * - Caching and data synchronization
 * - Real-time notifications
 */

interface UserPresenceData {
  userId: string;
  socketId: string;
  email: string;
  roles: string; // Stored as comma-separated string in Redis
  status: 'online' | 'offline';
  lastActiveAt: string;
  connectedAt?: string;
  disconnectedAt?: string;
}

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);

  constructor(@Inject('REDIS_CLIENT') private readonly redisClient: Redis) {}

  async onModuleDestroy() {
    await this.redisClient.quit();
    this.logger.log('📤 Redis connection closed');
  }

  // ============================================================================
  // USER PRESENCE MANAGEMENT
  // ============================================================================

  /**
   * Set user as online with socket connection info
   * @param userId - User identifier
   * @param socketId - Socket connection ID
   * @param userInfo - Additional user information
   */
  async setUserOnline(
    userId: string,
    socketId: string,
    userInfo: { email: string; roles: string[] },
  ): Promise<void> {
    const key = `user:presence:${userId}`;
    const socketKey = `socket:user:${socketId}`;

    const presenceData = {
      userId,
      socketId,
      email: userInfo.email,
      roles: userInfo.roles.join(','),
      status: 'online',
      lastActiveAt: new Date().toISOString(),
      connectedAt: new Date().toISOString(),
    };

    // Store user presence with 30-minute expiry (will be refreshed by heartbeat)
    await this.redisClient.setex(key, 1800, JSON.stringify(presenceData));

    // Store socket-to-user mapping with 30-minute expiry
    await this.redisClient.setex(socketKey, 1800, userId);

    // Add user to online users set
    await this.redisClient.sadd('users:online', userId);

    this.logger.debug(`✅ User ${userInfo.email} (${userId}) set as online`);
  }

  /**
   * Set user as offline and clean up their presence data
   * @param userId - User identifier
   * @param socketId - Socket connection ID
   */
  async setUserOffline(userId: string, socketId: string): Promise<void> {
    const key = `user:presence:${userId}`;
    const socketKey = `socket:user:${socketId}`;

    // Get current presence data to update last active time
    const presenceData = await this.redisClient.get(key);
    if (presenceData) {
      const data = JSON.parse(presenceData) as UserPresenceData;
      data.status = 'offline';
      data.lastActiveAt = new Date().toISOString();
      data.disconnectedAt = new Date().toISOString();

      // Store offline status with longer expiry (24 hours for "last seen")
      await this.redisClient.setex(key, 86400, JSON.stringify(data));
    }

    // Remove socket mapping
    await this.redisClient.del(socketKey);

    // Remove from online users set
    await this.redisClient.srem('users:online', userId);

    this.logger.debug(`📤 User ${userId} set as offline`);
  }

  /**
   * Update user's last active timestamp (heartbeat)
   * @param userId - User identifier
   */
  async updateUserActivity(userId: string): Promise<void> {
    const key = `user:presence:${userId}`;
    const presenceData = await this.redisClient.get(key);

    if (presenceData) {
      const data = JSON.parse(presenceData) as UserPresenceData;
      data.lastActiveAt = new Date().toISOString();

      // Refresh expiry to 30 minutes
      await this.redisClient.setex(key, 1800, JSON.stringify(data));
    }
  }

  /**
   * Get user's presence information
   * @param userId - User identifier
   * @returns User presence data or null if not found
   */
  async getUserPresence(userId: string): Promise<{
    userId: string;
    socketId: string;
    email: string;
    roles: string[];
    status: 'online' | 'offline';
    lastActiveAt: string;
    connectedAt?: string;
    disconnectedAt?: string;
  } | null> {
    const key = `user:presence:${userId}`;
    const presenceData = await this.redisClient.get(key);

    if (!presenceData) {
      return null;
    }

    const data = JSON.parse(presenceData) as UserPresenceData;
    return {
      ...data,
      roles: data.roles ? data.roles.split(',') : [],
    };
  }

  /**
   * Get all online users
   * @returns Array of online user IDs
   */
  async getOnlineUsers(): Promise<string[]> {
    return await this.redisClient.smembers('users:online');
  }

  /**
   * Get user ID from socket ID
   * @param socketId - Socket connection ID
   * @returns User ID or null if not found
   */
  async getUserIdFromSocket(socketId: string): Promise<string | null> {
    const socketKey = `socket:user:${socketId}`;
    return await this.redisClient.get(socketKey);
  }

  // ============================================================================
  // CACHING OPERATIONS
  // ============================================================================

  /**
   * Cache data with expiration
   * @param key - Cache key
   * @param data - Data to cache
   * @param ttlSeconds - Time to live in seconds (default: 1 hour)
   */
  async setCache(key: string, data: unknown, ttlSeconds = 3600): Promise<void> {
    await this.redisClient.setex(key, ttlSeconds, JSON.stringify(data));
  }

  /**
   * Get cached data
   * @param key - Cache key
   * @returns Cached data or null if not found
   */
  async getCache<T = unknown>(key: string): Promise<T | null> {
    const data = await this.redisClient.get(key);
    return data ? (JSON.parse(data) as T) : null;
  }

  /**
   * Delete cached data
   * @param key - Cache key
   */
  async deleteCache(key: string): Promise<void> {
    await this.redisClient.del(key);
  }

  // ============================================================================
  // UTILITY OPERATIONS
  // ============================================================================

  /**
   * Publish message to Redis channel for inter-service communication
   * @param channel - Channel name
   * @param message - Message to publish
   */
  async publish(channel: string, message: unknown): Promise<void> {
    await this.redisClient.publish(channel, JSON.stringify(message));
  }

  /**
   * Subscribe to Redis channel
   * @param channel - Channel name
   * @param callback - Message handler
   */
  async subscribe(
    channel: string,
    callback: (message: unknown) => void,
  ): Promise<void> {
    const subscriber = this.redisClient.duplicate();
    await subscriber.subscribe(channel);

    subscriber.on('message', (receivedChannel, message) => {
      if (receivedChannel === channel) {
        try {
          const parsedMessage = JSON.parse(message) as unknown;
          callback(parsedMessage);
        } catch (error) {
          this.logger.error(
            `Failed to parse message from channel ${channel}:`,
            error instanceof Error ? error.message : String(error),
          );
        }
      }
    });
  }

  /**
   * Get Redis client for advanced operations
   * @returns Redis client instance
   */
  getClient(): Redis {
    return this.redisClient;
  }

  /**
   * Health check - test Redis connection
   * @returns True if Redis is connected and responsive
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.redisClient.ping();
      return true;
    } catch (error) {
      this.logger.error(
        'Redis health check failed:',
        error instanceof Error ? error.message : String(error),
      );
      return false;
    }
  }
}
