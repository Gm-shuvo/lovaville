import {
  MicroserviceClient,
  PresenceChangeEvent,
  RelationshipRequestStatus,
  UserActivityStatus,
  UserPresenceData,
  UserPresenceStatus,
  UserWithRelationshipDto,
} from '@app/common';
import {
  MICROSERVICE_TOKENS,
  PRESENCE_EVENT_PATTERNS,
  SOCIAL_PATTERNS,
} from '@app/microservices';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { RedisService } from '../redis/redis.service';

/**
 * User Presence Tracking Service - Step 11 Implementation
 *
 * This service provides advanced user presence tracking:
 * - Friend-based presence notifications
 * - Activity status tracking (active, idle, typing)
 * - Last seen timestamps
 * - Presence persistence across sessions
 * - Integration with social relationships
 */

@Injectable()
export class UserPresenceService {
  private readonly logger = new Logger(UserPresenceService.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly redisService: RedisService,
    @Inject(MICROSERVICE_TOKENS.SOCIAL_SERVICE)
    private readonly socialService: ClientProxy,
  ) {}

  // ============================================================================
  // CORE PRESENCE MANAGEMENT
  // ============================================================================

  /**
   * Set user as online with comprehensive presence data
   * @param userId
   * @param socketId
   * @param userInfo
   * @param showOnlineStatus = true
   */
  async setUserOnline(
    userId: string,
    socketId: string,
    userInfo: {
      email: string;
      roles: string[];
      userAgent?: string;
      ipAddress?: string;
    },
    showOnlineStatus = true,
  ): Promise<PresenceChangeEvent | null> {
    try {
      // Get previous presence status
      const previousPresence = await this.getUserPresence(userId);
      const wasOnline = previousPresence?.status === UserPresenceStatus.ONLINE;

      // Create comprehensive presence data
      const presenceData: UserPresenceData = {
        userId,
        email: userInfo.email,
        socketId,
        status: UserPresenceStatus.ONLINE,
        activityStatus: UserActivityStatus.ACTIVE,
        lastActiveAt: new Date().toISOString(),
        connectedAt: new Date().toISOString(),
        deviceInfo: {
          userAgent: userInfo.userAgent ?? 'Unknown',
          ipAddress: userInfo.ipAddress ?? 'Unknown',
        },
        showOnlineStatus,
      };

      this.logger.debug(
        `👤 Setting user online: ${userInfo.email}, showOnlineStatus: ${showOnlineStatus}, status: online`,
      );

      // Store in Redis with extended data
      await this.storeUserPresence(userId, presenceData);

      // Add to online users set
      await this.redisService.getClient().sadd('users:online', userId);

      // Track this socket connection for the user
      await this.redisService
        .getClient()
        .sadd(`user:sockets:${userId}`, socketId);

      // Store socket-to-user mapping
      await this.redisService
        .getClient()
        .setex(`socket:user:${socketId}`, 1800, userId);

      this.logger.debug(`✅ User ${userInfo.email} (${userId}) set as online`);

      // Return presence change event only if status actually changed
      if (!wasOnline) {
        return {
          userId,
          email: userInfo.email,
          status: UserPresenceStatus.ONLINE,
          activityStatus: UserActivityStatus.ACTIVE,
          timestamp: new Date(),
          previousStatus:
            previousPresence?.status ?? UserPresenceStatus.OFFLINE,
        };
      }

      return null;
    } catch (error) {
      this.logger.error(`Failed to set user ${userId} online:`, error);
      return null;
    }
  }

  /**
   * Set user as offline with cleanup - only if no other connections exist
   */
  async setUserOffline(
    userId: string,
    socketId: string,
  ): Promise<PresenceChangeEvent | null> {
    try {
      // Get current presence data
      const currentPresence = await this.getUserPresence(userId);
      if (!currentPresence) {
        this.logger.debug(
          `User ${userId} presence not found, skipping offline update`,
        );
        return null;
      }

      const wasOnline = currentPresence.status === UserPresenceStatus.ONLINE;

      // Remove this socket from user's socket set
      await this.redisService
        .getClient()
        .srem(`user:sockets:${userId}`, socketId);

      // Check if user has any other active connections
      const remainingConnections = await this.redisService
        .getClient()
        .smembers(`user:sockets:${userId}`);

      // Remove socket mapping
      await this.redisService.getClient().del(`socket:user:${socketId}`);

      // Only set user offline if they have no remaining connections
      if (remainingConnections.length === 0) {
        // Update presence data for offline status
        const offlinePresenceData: UserPresenceData = {
          ...currentPresence,
          status: UserPresenceStatus.OFFLINE,
          activityStatus: UserActivityStatus.AWAY,
          lastActiveAt: new Date().toISOString(),
          disconnectedAt: new Date().toISOString(),
        };

        // Store offline status with longer expiry (24 hours for "last seen")
        await this.storeUserPresence(userId, offlinePresenceData, 86400);

        // Remove from online users set
        await this.redisService.getClient().srem('users:online', userId);

        // Clean up empty socket set
        await this.redisService.getClient().del(`user:sockets:${userId}`);

        this.logger.debug(
          `📤 User ${currentPresence.email} (${userId}) set as offline - all connections closed`,
        );

        // Return presence change event only if status actually changed
        if (wasOnline) {
          return {
            userId,
            email: currentPresence.email,
            status: UserPresenceStatus.OFFLINE,
            activityStatus: UserActivityStatus.AWAY,
            timestamp: new Date(),
            previousStatus: UserPresenceStatus.ONLINE,
          };
        }
      } else {
        this.logger.debug(
          `🔌 User ${currentPresence.email} (${userId}) disconnected socket ${socketId}, but ${remainingConnections.length} connections remain`,
        );
      }

      return null;
    } catch (error) {
      this.logger.error(`Failed to set user ${userId} offline:`, error);
      return null;
    }
  }

  /**
   * Update user activity status (typing, idle, active)
   */
  async updateUserActivity(
    userId: string,
    activityStatus: UserActivityStatus = UserActivityStatus.ACTIVE,
  ): Promise<PresenceChangeEvent | null> {
    try {
      const currentPresence = await this.getUserPresence(userId);
      if (
        !currentPresence ||
        currentPresence.status === UserPresenceStatus.OFFLINE
      ) {
        return null;
      }

      // Check if activity status actually changed
      const hasActivityChanged =
        currentPresence.activityStatus !== activityStatus;

      const updatedPresence: UserPresenceData = {
        ...currentPresence,
        activityStatus,
        lastActiveAt: new Date().toISOString(),
      };

      await this.storeUserPresence(userId, updatedPresence);

      this.logger.debug(
        `🔄 Updated activity for user ${userId}: ${activityStatus}`,
      );

      // Return presence change event only if activity status actually changed
      if (hasActivityChanged) {
        return {
          userId,
          email: currentPresence.email,
          status: currentPresence.status,
          activityStatus,
          timestamp: new Date(),
          previousStatus: currentPresence.status,
        };
      }

      return null;
    } catch (error) {
      this.logger.error(`Failed to update activity for user ${userId}:`, error);
      return null;
    }
  }

  // ============================================================================
  // FRIEND-BASED PRESENCE NOTIFICATIONS
  // ============================================================================

  /**
   * Notify friends of activity status changes (active, idle, away)
   */
  async notifyFriendsOfActivityChange(
    presenceEvent: PresenceChangeEvent,
    emitFunction: (event: string, data: unknown, userIds: string[]) => void,
  ): Promise<void> {
    try {
      const friendIds = await this.getFriendsToNotify(presenceEvent.userId);

      if (friendIds.length === 0) {
        this.logger.debug(
          `No friends to notify for user ${presenceEvent.userId} activity change`,
        );
        return;
      }

      // Get full presence data for the notification
      const presenceData = await this.getUserPresence(presenceEvent.userId);
      if (!presenceData?.showOnlineStatus) {
        this.logger.debug(
          `User ${presenceEvent.userId} has disabled online status sharing`,
        );
        return;
      }

      // Prepare notification data for activity change
      const activityNotificationData = {
        userId: presenceEvent.userId,
        email: presenceEvent.email,
        status: presenceEvent.status,
        activityStatus: presenceEvent.activityStatus,
        lastActiveAt: presenceData.lastActiveAt,
        timestamp: presenceEvent.timestamp,
      };

      // Emit activity status change event to friends using PRESENCE_CHANGED
      emitFunction(
        PRESENCE_EVENT_PATTERNS.PRESENCE_CHANGED,
        activityNotificationData,
        friendIds,
      );

      this.logger.debug(
        `📢 Notified ${friendIds.length} friends about ${presenceEvent.email}'s activity change: ${presenceEvent.activityStatus}`,
      );
    } catch (error) {
      this.logger.error('Failed to notify friends of activity change:', error);
    }
  }

  /**
   * Get friends who should be notified of presence changes
   * Integrates with social service to get actual friends list
   */
  async getFriendsToNotify(userId: string): Promise<string[]> {
    try {
      // Check cache first for performance
      const friendsKey = `user:friends:${userId}`;
      const cachedFriends =
        await this.redisService.getCache<string[]>(friendsKey);

      if (cachedFriends) {
        this.logger.debug(
          `Found cached friends for user ${userId}: ${cachedFriends.length} friends`,
        );
        return cachedFriends;
      }

      // Call social service to get user's friends
      this.logger.debug(
        `Fetching friends from social service for user ${userId}`,
      );

      const friendsResponse = await this.microserviceClient.sendSafe<
        UserWithRelationshipDto[]
      >(this.socialService, SOCIAL_PATTERNS.GET_FRIENDS, userId);

      if (!friendsResponse.success) {
        return [];
      }

      const friends = friendsResponse.data;

      // Extract friend IDs from the response
      const friendIds = friends
        .filter(
          (friend) =>
            friend.relationshipStatus === RelationshipRequestStatus.ACCEPTED,
        ) // Only accepted friends
        .map((friend) => friend.id);

      this.logger.debug(
        `Found ${friendIds.length} accepted friends for user ${userId} (out of ${friendsResponse.data.length} total relationships)`,
      );

      // Cache the friends list for 5 minutes to improve performance
      await this.redisService.setCache(friendsKey, friendIds, 300);

      return friendIds;
    } catch (error) {
      this.logger.error(`Failed to get friends for user ${userId}:`, error);
      return [];
    }
  }

  /**
   * Notify friends about presence changes
   */
  async notifyFriendsOfPresenceChange(
    presenceEvent: PresenceChangeEvent,
    emitFunction: (event: string, data: unknown, userIds: string[]) => void,
  ): Promise<void> {
    try {
      const friendIds = await this.getFriendsToNotify(presenceEvent.userId);

      if (friendIds.length === 0) {
        this.logger.debug(
          `No friends to notify for user ${presenceEvent.userId}`,
        );
        return;
      }

      // Get full presence data for the notification
      const presenceData = await this.getUserPresence(presenceEvent.userId);
      if (!presenceData?.showOnlineStatus) {
        this.logger.debug(
          `User ${presenceEvent.userId} has disabled online status sharing`,
        );
        return;
      }

      // Prepare notification data
      const notificationData = {
        userId: presenceEvent.userId,
        email: presenceEvent.email,
        status: presenceEvent.status,
        activityStatus: presenceEvent.activityStatus,
        lastActiveAt: presenceData.lastActiveAt,
        timestamp: presenceEvent.timestamp,
      };

      // Emit presence change event to friends
      const eventName =
        presenceEvent.status === UserPresenceStatus.ONLINE
          ? PRESENCE_EVENT_PATTERNS.USER_ONLINE
          : PRESENCE_EVENT_PATTERNS.USER_OFFLINE;

      emitFunction(eventName, notificationData, friendIds);

      this.logger.debug(
        `📢 Notified ${friendIds.length} friends about ${presenceEvent.email}'s presence change: ${presenceEvent.status}`,
      );
    } catch (error) {
      this.logger.error('Failed to notify friends of presence change:', error);
    }
  }

  // ============================================================================
  // PRESENCE QUERIES
  // ============================================================================

  /**
   * Get user's current presence information
   */
  async getUserPresence(userId: string): Promise<UserPresenceData | null> {
    try {
      const key = `user:presence:${userId}`;
      const presenceData = await this.redisService.getClient().get(key);

      if (!presenceData) {
        return null;
      }

      return JSON.parse(presenceData) as UserPresenceData;
    } catch (error) {
      this.logger.error(`Failed to get presence for user ${userId}:`, error);
      return null;
    }
  }

  /**
   * Get presence information for multiple users
   */
  async getBulkUserPresence(
    userIds: string[],
  ): Promise<Map<string, UserPresenceData>> {
    const presenceMap = new Map<string, UserPresenceData>();

    try {
      const pipeline = this.redisService.getClient().pipeline();

      userIds.forEach((userId) => {
        pipeline.get(`user:presence:${userId}`);
      });

      const results = await pipeline.exec();

      if (results) {
        results.forEach((result, index) => {
          const userId = userIds[index];
          const [error, data] = result;

          if (!error && data) {
            try {
              const presenceData = JSON.parse(
                data as string,
              ) as UserPresenceData;
              presenceMap.set(userId, presenceData);
            } catch (parseError) {
              this.logger.error(
                `Failed to parse presence data for user ${userId}:`,
                parseError,
              );
            }
          }
        });
      }
    } catch (error) {
      this.logger.error('Failed to get bulk user presence:', error);
    }

    return presenceMap;
  }

  /**
   * Get all currently online users
   */
  async getOnlineUsers(): Promise<UserPresenceData[]> {
    try {
      const onlineUserIds = await this.redisService
        .getClient()
        .smembers('users:online');

      this.logger.debug(
        `📊 Online user IDs from Redis: ${onlineUserIds.length} users`,
        onlineUserIds,
      );

      const presenceMap = await this.getBulkUserPresence(onlineUserIds);

      this.logger.debug(
        `📊 Retrieved presence data for ${presenceMap.size} users`,
      );

      // Log each user's presence data for debugging
      Array.from(presenceMap.values()).forEach((presence) => {
        this.logger.debug(
          `📊 User ${presence.email}: status=${presence.status}, showOnlineStatus=${presence.showOnlineStatus}`,
        );
      });

      // TEMPORARY: Return all online users regardless of showOnlineStatus for debugging
      const allOnlineUsers = Array.from(presenceMap.values()).filter(
        (presence) => presence.status === UserPresenceStatus.ONLINE,
      );

      const filteredUsers = Array.from(presenceMap.values()).filter(
        (presence) =>
          presence.status === UserPresenceStatus.ONLINE &&
          presence.showOnlineStatus,
      );

      this.logger.debug(
        `📊 All online users: ${allOnlineUsers.length}/${presenceMap.size} (status=online)`,
      );
      this.logger.debug(
        `📊 Filtered online users: ${filteredUsers.length}/${presenceMap.size} (status=online AND showOnlineStatus=true)`,
      );

      // TEMPORARY: Return all online users to see if showOnlineStatus is the issue
      this.logger.debug(
        '📊 TEMPORARILY returning all online users regardless of showOnlineStatus setting',
      );
      return filteredUsers;
    } catch (error) {
      this.logger.error('Failed to get online users:', error);
      return [];
    }
  }

  /**
   * Get friends' presence status
   */
  async getFriendsPresence(userId: string): Promise<UserPresenceData[]> {
    try {
      const friendIds = await this.getFriendsToNotify(userId);
      if (friendIds.length === 0) {
        return [];
      }

      const presenceMap = await this.getBulkUserPresence(friendIds);

      return Array.from(presenceMap.values()).filter(
        (presence) => presence.showOnlineStatus,
      );
    } catch (error) {
      this.logger.error(
        `Failed to get friends presence for user ${userId}:`,
        error,
      );
      return [];
    }
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Store user presence data in Redis
   */
  private async storeUserPresence(
    userId: string,
    presenceData: UserPresenceData,
    ttlSeconds = 1800, // 30 minutes default
  ): Promise<void> {
    const key = `user:presence:${userId}`;
    await this.redisService
      .getClient()
      .setex(key, ttlSeconds, JSON.stringify(presenceData));
  }

  /**
   * Get user ID from socket ID
   */
  async getUserIdFromSocket(socketId: string): Promise<string | null> {
    try {
      return await this.redisService.getClient().get(`socket:user:${socketId}`);
    } catch (error) {
      this.logger.error(
        `Failed to get user ID from socket ${socketId}:`,
        error,
      );
      return null;
    }
  }

  /**
   * Get active connection count for a user
   */
  async getUserConnectionCount(userId: string): Promise<number> {
    try {
      const connections = await this.redisService
        .getClient()
        .smembers(`user:sockets:${userId}`);
      return connections.length;
    } catch (error) {
      this.logger.error(
        `Failed to get connection count for user ${userId}:`,
        error,
      );
      return 0;
    }
  }

  /**
   * Get all tracked socket IDs for a user from Redis
   */
  async getTrackedSocketIds(userId: string): Promise<string[]> {
    try {
      return await this.redisService
        .getClient()
        .smembers(`user:sockets:${userId}`);
    } catch (error) {
      this.logger.error(
        `Failed to get tracked socket IDs for user ${userId}:`,
        error,
      );
      return [];
    }
  }

  /**
   * Remove specific socket IDs from the user's tracked set
   */
  async removeTrackedSocketIds(
    userId: string,
    socketIds: string[],
  ): Promise<void> {
    try {
      if (socketIds.length === 0) return;
      await this.redisService
        .getClient()
        .srem(`user:sockets:${userId}`, ...socketIds);
      for (const socketId of socketIds) {
        await this.redisService.getClient().del(`socket:user:${socketId}`);
      }
    } catch (error) {
      this.logger.error(
        `Failed to remove tracked socket IDs for user ${userId}:`,
        error,
      );
    }
  }

  /**
   * Forcefully set a user offline by clearing tracked sockets and updating presence
   * Used as a safety net when stale socket IDs accumulated due to earlier issues
   */
  async forceSetUserOffline(userId: string): Promise<void> {
    try {
      const currentPresence = await this.getUserPresence(userId);
      if (!currentPresence) {
        // Ensure sets are cleared anyway
        await this.redisService.getClient().del(`user:sockets:${userId}`);
        await this.redisService.getClient().srem('users:online', userId);
        return;
      }

      const offlinePresenceData: UserPresenceData = {
        ...currentPresence,
        status: UserPresenceStatus.OFFLINE,
        activityStatus: UserActivityStatus.AWAY,
        lastActiveAt: new Date().toISOString(),
        disconnectedAt: new Date().toISOString(),
      };

      await this.storeUserPresence(userId, offlinePresenceData, 86400);
      await this.redisService.getClient().srem('users:online', userId);
      await this.redisService.getClient().del(`user:sockets:${userId}`);

      this.logger.log(
        `🛠️ Force-set user ${currentPresence.email} (${userId}) offline and cleared stale sockets`,
      );
    } catch (error) {
      this.logger.error(`Failed to force set user ${userId} offline:`, error);
    }
  }

  /**
   * Get total active connections across all users
   */
  async getTotalActiveConnections(): Promise<number> {
    try {
      const onlineUserIds = await this.redisService
        .getClient()
        .smembers('users:online');
      let totalConnections = 0;

      for (const userId of onlineUserIds) {
        const connectionCount = await this.getUserConnectionCount(userId);
        totalConnections += connectionCount;
      }

      return totalConnections;
    } catch (error) {
      this.logger.error('Failed to get total active connections:', error);
      return 0;
    }
  }

  /**
   * Clean up expired presence data and stale socket connections
   */
  async cleanupExpiredPresence(): Promise<void> {
    try {
      // This would typically be called by a scheduled job
      // to clean up any inconsistent data
      const onlineUserIds = await this.redisService
        .getClient()
        .smembers('users:online');
      const expiredUsers: string[] = [];

      for (const userId of onlineUserIds) {
        const presence = await this.getUserPresence(userId);
        if (!presence || presence.status !== UserPresenceStatus.ONLINE) {
          expiredUsers.push(userId);
        }
      }

      if (expiredUsers.length > 0) {
        // Clean up expired users from online set
        await this.redisService
          .getClient()
          .srem('users:online', ...expiredUsers);

        // Clean up their socket tracking sets
        for (const userId of expiredUsers) {
          await this.redisService.getClient().del(`user:sockets:${userId}`);
        }

        this.logger.log(
          `🧹 Cleaned up ${expiredUsers.length} expired presence entries and their socket tracking`,
        );
      }

      // Clean up orphaned socket mappings (sockets that exist but user is not online)
      const socketKeys = await this.redisService
        .getClient()
        .keys('socket:user:*');
      let orphanedSockets = 0;

      for (const socketKey of socketKeys) {
        const userId = await this.redisService.getClient().get(socketKey);
        if (userId) {
          const isUserOnline = await this.redisService
            .getClient()
            .sismember('users:online', userId);
          if (!isUserOnline) {
            await this.redisService.getClient().del(socketKey);
            orphanedSockets++;
          }
        }
      }

      if (orphanedSockets > 0) {
        this.logger.log(
          `🧹 Cleaned up ${orphanedSockets} orphaned socket mappings`,
        );
      }
    } catch (error) {
      this.logger.error('Failed to cleanup expired presence:', error);
    }
  }

  /**
   * Update privacy setting for showing online status
   */
  async updateOnlineStatusVisibility(
    userId: string,
    showOnlineStatus: boolean,
  ): Promise<void> {
    try {
      const currentPresence = await this.getUserPresence(userId);
      if (!currentPresence) {
        return;
      }

      const updatedPresence: UserPresenceData = {
        ...currentPresence,
        showOnlineStatus,
      };

      await this.storeUserPresence(userId, updatedPresence);

      this.logger.debug(
        `🔒 Updated online status visibility for user ${userId}: ${showOnlineStatus}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update online status visibility for user ${userId}:`,
        error,
      );
    }
  }

  /**
   * Health check for presence service
   */
  async healthCheck(): Promise<{
    healthy: boolean;
    totalOnlineUsers: number;
    totalActiveConnections: number;
    redisConnected: boolean;
  }> {
    try {
      const redisHealthy = await this.redisService.healthCheck();
      const onlineUsers = await this.redisService
        .getClient()
        .smembers('users:online');
      const totalConnections = await this.getTotalActiveConnections();

      return {
        healthy: redisHealthy,
        totalOnlineUsers: onlineUsers.length,
        totalActiveConnections: totalConnections,
        redisConnected: redisHealthy,
      };
    } catch (error) {
      this.logger.error('Presence service health check failed:', error);
      return {
        healthy: false,
        totalOnlineUsers: 0,
        totalActiveConnections: 0,
        redisConnected: false,
      };
    }
  }
}
