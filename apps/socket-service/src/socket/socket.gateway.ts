import { IJwtPayload, UserActivityStatus } from '@app/common';
import {
  CONNECTION_EVENT_PATTERNS,
  MESSAGE_SOCKET_PATTERNS,
  NOTIFICATION_EVENT_PATTERNS,
  PRESENCE_EVENT_PATTERNS,
  SYSTEM_EVENT_PATTERNS,
} from '@app/microservices';
import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SocketJwtGuard } from '../auth/socket-jwt.guard';
import { UserPresenceService } from '../presence/user-presence.service';
import { RedisService } from '../redis/redis.service';
import { ISocketGateway } from './handlers/base-socket.handler';
import {
  BulkNotificationDeliveryRequest,
  NotificationDeliveryRequest,
  NotificationHandler,
  NotificationPayload,
} from './handlers/notification.handler';

/**
 * Advanced Presence Socket Gateway - Enhanced with Notification Delivery
 *
 * This gateway provides comprehensive user presence tracking and real-time notification delivery:
 * - JWT token validation on connection
 * - Advanced user presence tracking with activity status
 * - Friend-based presence notifications
 * - Real-time notification delivery to online users (via NotificationHandler)
 * - Unread count updates and notification state management
 * - Privacy-aware presence sharing
 * - Connection/disconnection handling with comprehensive presence management
 */
@WebSocketGateway({
  cors: {
    origin: [
      process.env.FRONTEND_URL ?? 'http://localhost:3000',
      'http://localhost:3000',
      'http://192.168.142.158:3000',
    ],
    credentials: true,
  },
  transports: ['websocket', 'polling'], // Enable both for fallback
  maxHttpBufferSize: 1e6, // 1MB buffer limit
  pingTimeout: 60000, // 60 seconds
  pingInterval: 25000, // 25 seconds
})
export class SocketGateway
  implements
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
    ISocketGateway
{
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('SocketGateway');
  private connectedClients = new Map<
    string,
    { socketId: string; connectedAt: Date }
  >();
  authenticatedUsers = new Map<
    string,
    { userId: string; socketId: string; user: IJwtPayload; connectedAt: Date }
  >();

  constructor(
    private readonly jwtGuard: SocketJwtGuard,
    private readonly redisService: RedisService,
    private readonly presenceService: UserPresenceService,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  /**
   * Get user display name from JWT payload
   */
  private getUserDisplayName(user: IJwtPayload): string {
    if (user.email) {
      // Extract name from email (e.g., "john.doe@example.com" -> "John Doe")
      const emailPart = user.email.split('@')[0];
      if (emailPart.includes('.')) {
        return emailPart
          .split('.')
          .map(
            (part) =>
              part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
          )
          .join(' ');
      }
      // If no dot in email part, just capitalize it
      return (
        emailPart.charAt(0).toUpperCase() + emailPart.slice(1).toLowerCase()
      );
    }
    return `User ${user.sub.slice(0, 8)}`;
  }

  // ============================================================================
  // GATEWAY LIFECYCLE EVENTS
  // ============================================================================

  afterInit() {
    this.logger.log(
      '🚀 Socket.IO server initialized with advanced presence tracking',
    );
    this.logger.log(`📡 Listening for WebSocket connections...`);

    // Initialize notification handler
    this.notificationHandler.initialize(this);

    // Test Redis and presence service connections
    void this.testServices();
  }

  private async testServices() {
    const redisHealthy = await this.redisService.healthCheck();
    const presenceHealth = await this.presenceService.healthCheck();

    if (redisHealthy) {
      this.logger.log('✅ Redis connection verified');
    } else {
      this.logger.error('❌ Redis connection failed');
    }

    if (presenceHealth.healthy) {
      this.logger.log(
        `✅ Presence service healthy (${presenceHealth.totalOnlineUsers} users online, ${presenceHealth.totalActiveConnections} total connections)`,
      );
    } else {
      this.logger.error('❌ Presence service unhealthy');
    }
  }

  async handleConnection(client: Socket) {
    const clientId = client.id;
    const userAgent = client.handshake.headers['user-agent'] ?? 'Unknown';
    const ipAddress = client.handshake.address;

    this.logger.log(`📥 Client attempting connection: ${clientId}`);
    this.logger.debug(`  User Agent: ${userAgent}`);
    this.logger.debug(`  IP Address: ${ipAddress}`);

    try {
      // Attempt JWT authentication
      const user = await this.jwtGuard.validateToken(client);

      if (!user) {
        // Authentication failed - close connection
        this.logger.warn(
          `🚫 Authentication failed for ${clientId} - closing connection`,
        );
        client.emit(CONNECTION_EVENT_PATTERNS.AUTH_ERROR, {
          message: 'Authentication required: Invalid or missing JWT token',
          code: 'AUTH_FAILED',
          timestamp: new Date(),
        });
        client.disconnect(true);
        return;
      }

      // Authentication successful
      const userId = user.sub;
      const connectionTime = new Date();

      // Store client connection info (in-memory for fast access)
      this.connectedClients.set(clientId, {
        socketId: clientId,
        connectedAt: connectionTime,
      });

      // Store authenticated user info (in-memory for fast access)
      this.authenticatedUsers.set(clientId, {
        userId,
        socketId: clientId,
        user,
        connectedAt: connectionTime,
      });

      // Set user online using advanced presence service
      const presenceEvent = await this.presenceService.setUserOnline(
        userId,
        clientId,
        {
          email: user.email,
          roles: user.roles,
          userAgent,
          ipAddress,
        },
      );

      // Get user's connection count for debugging
      const userConnectionCount =
        await this.presenceService.getUserConnectionCount(userId);

      this.logger.log(
        `✅ User authenticated: ${user.email} (${userId}) - socket: ${clientId}`,
      );
      this.logger.debug(`  Total connections: ${this.connectedClients.size}`);
      this.logger.debug(
        `  Authenticated users: ${this.authenticatedUsers.size}`,
      );
      this.logger.debug(`  This user's connections: ${userConnectionCount}`);

      // Join user to their personal room for targeted notifications and messaging
      await client.join(`user:${userId}`);
      this.logger.debug(`  Joined room: user:${userId}`);

      // Get current online users count
      const onlineUsers = await this.presenceService.getOnlineUsers();

      // Send authentication success message
      client.emit(CONNECTION_EVENT_PATTERNS.AUTH_SUCCESS, {
        message: 'Successfully authenticated! 🎉',
        user: {
          id: userId,
          email: user.email,
          roles: user.roles,
        },
        clientId,
        timestamp: connectionTime,
        serverTime: connectionTime.toISOString(),
        totalOnlineUsers: onlineUsers.length,
      });

      // Send welcome message to the authenticated client
      client.emit(CONNECTION_EVENT_PATTERNS.CONNECTION_ESTABLISHED, {
        message: `Welcome back, ${user.email}! 🎉`,
        user: {
          id: userId,
          email: user.email,
          roles: user.roles,
        },
        clientId,
        timestamp: connectionTime,
        serverTime: connectionTime.toISOString(),
        totalOnlineUsers: onlineUsers.length,
      });

      // Broadcast user online status to all clients (optional)
      client.broadcast.emit(CONNECTION_EVENT_PATTERNS.USER_CONNECTED, {
        message: 'An authenticated user has connected',
        totalConnections: this.connectedClients.size,
        authenticatedUsers: this.authenticatedUsers.size,
        totalOnlineUsers: onlineUsers.length,
        timestamp: connectionTime,
      });

      // Notify friends of presence change if status actually changed
      if (presenceEvent) {
        await this.presenceService.notifyFriendsOfPresenceChange(
          presenceEvent,
          (event, data, userIds) => this.emitToUsers(event, data, userIds),
        );
      }

      // AUTO-PUSH: Send initial presence data to the newly connected user
      try {
        // 1. Send user's own presence
        const myPresence = await this.presenceService.getUserPresence(userId);
        if (myPresence) {
          client.emit(PRESENCE_EVENT_PATTERNS.MY_PRESENCE, {
            presence: myPresence,
            timestamp: new Date(),
          });
          this.logger.debug(`📤 Auto-sent my_presence to ${user.email}`);
        }

        // 2. Send friends presence
        const friendsPresence =
          await this.presenceService.getFriendsPresence(userId);
        client.emit(PRESENCE_EVENT_PATTERNS.FRIENDS_PRESENCE, {
          friends: friendsPresence,
          totalCount: friendsPresence.length,
          timestamp: new Date(),
        });
        this.logger.debug(
          `📤 Auto-sent friends_presence to ${user.email} (${friendsPresence.length} friends)`,
        );

        // 3. Send online users
        client.emit(PRESENCE_EVENT_PATTERNS.ONLINE_USERS, {
          totalCount: onlineUsers.length,
          users: onlineUsers.map((onlineUser) => ({
            userId: onlineUser.userId,
            email: onlineUser.email,
            status: onlineUser.status,
            activityStatus: onlineUser.activityStatus,
            lastActiveAt: onlineUser.lastActiveAt,
            connectedAt: onlineUser.connectedAt,
          })),
          timestamp: new Date(),
        });
        this.logger.debug(
          `📤 Auto-sent online_users to ${user.email} (${onlineUsers.length} users)`,
        );
      } catch (presenceError) {
        this.logger.error(
          `Failed to send initial presence data to ${user.email}:`,
          presenceError,
        );
      }
    } catch (error) {
      this.logger.error(`💥 Connection error for ${clientId}:`, error);
      client.emit(CONNECTION_EVENT_PATTERNS.CONNECTION_ERROR, {
        message: 'Connection failed due to server error',
        code: 'CONNECTION_ERROR',
        timestamp: new Date(),
      });
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket) {
    const clientId = client.id;

    // Get authenticated user info before cleanup
    const userInfo = this.authenticatedUsers.get(clientId);
    const userId = userInfo?.userId;

    // Remove client from our tracking
    this.connectedClients.delete(clientId);
    this.authenticatedUsers.delete(clientId);

    if (userInfo && userId) {
      this.logger.log(
        `📤 Authenticated user disconnected: ${userInfo.user.email} (${userId}) - socket: ${clientId}`,
      );

      // Set user offline using advanced presence service
      const presenceEvent = await this.presenceService.setUserOffline(
        userId,
        clientId,
      );

      // SAFETY NET: if presenceEvent is null because many stale sockets remain,
      // and the server no longer sees those sockets attached, proactively clear them
      if (!presenceEvent) {
        try {
          const trackedSockets =
            await this.presenceService.getTrackedSocketIds(userId);
          const missing = trackedSockets.filter(
            (sid) => !this.server.sockets.sockets.has(sid),
          );
          if (missing.length > 0) {
            this.logger.warn(
              `🧹 Detected ${missing.length} stale sockets for user ${userInfo.user.email}. Cleaning up...`,
            );
            await this.presenceService.removeTrackedSocketIds(userId, missing);
            const remaining =
              await this.presenceService.getTrackedSocketIds(userId);
            if (remaining.length === 0) {
              await this.presenceService.forceSetUserOffline(userId);
            }
          }
        } catch (cleanupError) {
          this.logger.error('Stale socket cleanup failed:', cleanupError);
        }
      }

      // Leave user room (handle promise properly)
      void client.leave(`user:${userId}`);

      // Get updated online users count
      const onlineUsers = await this.presenceService.getOnlineUsers();

      // Notify other clients about disconnection
      client.broadcast.emit('user_disconnected', {
        message: 'An authenticated user has disconnected',
        totalConnections: this.connectedClients.size,
        authenticatedUsers: this.authenticatedUsers.size,
        totalOnlineUsers: onlineUsers.length,
        timestamp: new Date(),
      });

      // Notify friends of presence change if status actually changed
      if (presenceEvent) {
        await this.presenceService.notifyFriendsOfPresenceChange(
          presenceEvent,
          (event, data, userIds) => this.emitToUsers(event, data, userIds),
        );
      }
    } else {
      this.logger.log(`📤 Unauthenticated client disconnected: ${clientId}`);
    }

    this.logger.debug(`  Total connections: ${this.connectedClients.size}`);
    this.logger.debug(`  Authenticated users: ${this.authenticatedUsers.size}`);
  }

  // ============================================================================
  // ENHANCED MESSAGE HANDLERS WITH PRESENCE TRACKING
  // ============================================================================

  @SubscribeMessage(SYSTEM_EVENT_PATTERNS.HELLO_MESSAGE)
  handleHelloMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { message?: string; name?: string },
  ) {
    const clientId = client.id;
    const { message = 'Hello from client!', name = 'Anonymous' } = data;
    const userInfo = this.authenticatedUsers.get(clientId);

    this.logger.log(
      `💬 Hello message from ${userInfo?.user.email ?? 'Unknown'} (${clientId}): "${message}" by ${name}`,
    );

    // Send response back to the specific client
    client.emit(SYSTEM_EVENT_PATTERNS.HELLO_RESPONSE, {
      message: `Hello ${name}! Server received: "${message}"`,
      clientId,
      timestamp: new Date(),
      serverResponse: true,
      authenticatedAs: userInfo?.user.email ?? 'Not authenticated',
    });
  }

  @SubscribeMessage(CONNECTION_EVENT_PATTERNS.PING)
  async handlePingMessage(@ConnectedSocket() client: Socket) {
    const clientId = client.id;
    const timestamp = new Date();
    const userInfo = this.authenticatedUsers.get(clientId);

    this.logger.debug(
      `🏓 Ping from ${userInfo?.user.email ?? 'Unknown'} (${clientId})`,
    );

    // Update user activity in presence service if authenticated
    if (userInfo?.userId) {
      const activityChangeEvent = await this.presenceService.updateUserActivity(
        userInfo.userId,
        UserActivityStatus.ACTIVE,
      );

      // Notify friends of activity status change if status actually changed
      if (activityChangeEvent) {
        await this.presenceService.notifyFriendsOfActivityChange(
          activityChangeEvent,
          (event, data, userIds) => this.emitToUsers(event, data, userIds),
        );
      }
    }

    // Send pong response
    client.emit(CONNECTION_EVENT_PATTERNS.PONG, {
      clientId,
      timestamp,
      serverTime: timestamp.toISOString(),
      authenticatedAs: userInfo?.user.email ?? 'Not authenticated',
    });
  }

  // ============================================================================
  // NEW PRESENCE-RELATED MESSAGE HANDLERS
  // ============================================================================

  @SubscribeMessage(PRESENCE_EVENT_PATTERNS.UPDATE_ACTIVITY_STATUS)
  async handleUpdateActivityStatus(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { activityStatus: UserActivityStatus },
  ) {
    const userInfo = this.authenticatedUsers.get(client.id);

    if (!userInfo) {
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    const { activityStatus } = data;

    // Validate activity status
    if (!Object.values(UserActivityStatus).includes(activityStatus)) {
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Invalid activity status',
        code: 'INVALID_ACTIVITY_STATUS',
        validStatuses: Object.values(UserActivityStatus),
      });
      return;
    }

    try {
      const activityChangeEvent = await this.presenceService.updateUserActivity(
        userInfo.userId,
        activityStatus,
      );

      client.emit(PRESENCE_EVENT_PATTERNS.ACTIVITY_STATUS_UPDATED, {
        activityStatus,
        timestamp: new Date(),
      });

      this.logger.debug(
        `🔄 Updated activity status for ${userInfo.user.email}: ${activityStatus}`,
      );

      // Notify friends of activity status change if status actually changed
      if (activityChangeEvent) {
        await this.presenceService.notifyFriendsOfActivityChange(
          activityChangeEvent,
          (event, data, userIds) => this.emitToUsers(event, data, userIds),
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to update activity status for user ${userInfo.userId}:`,
        error,
      );
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Failed to update activity status',
        code: 'UPDATE_FAILED',
      });
    }
  }

  @SubscribeMessage(PRESENCE_EVENT_PATTERNS.GET_MY_PRESENCE)
  async handleGetMyPresence(@ConnectedSocket() client: Socket) {
    const userInfo = this.authenticatedUsers.get(client.id);

    if (!userInfo) {
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    try {
      const presence = await this.presenceService.getUserPresence(
        userInfo.userId,
      );

      client.emit(PRESENCE_EVENT_PATTERNS.MY_PRESENCE, {
        presence,
        timestamp: new Date(),
      });

      this.logger.debug(`👤 Presence request from ${userInfo.user.email}`);
    } catch (error) {
      this.logger.error(
        `Failed to get presence for user ${userInfo.userId}:`,
        error,
      );
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Failed to get presence',
        code: 'FETCH_ERROR',
      });
    }
  }

  @SubscribeMessage(PRESENCE_EVENT_PATTERNS.GET_FRIENDS_PRESENCE)
  async handleGetFriendsPresence(@ConnectedSocket() client: Socket) {
    const userInfo = this.authenticatedUsers.get(client.id);

    if (!userInfo) {
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    try {
      const friendsPresence = await this.presenceService.getFriendsPresence(
        userInfo.userId,
      );

      client.emit(PRESENCE_EVENT_PATTERNS.FRIENDS_PRESENCE, {
        friends: friendsPresence,
        totalCount: friendsPresence.length,
        timestamp: new Date(),
      });

      this.logger.debug(
        `👥 Friends presence request from ${userInfo.user.email} - found ${friendsPresence.length} friends`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to get friends presence for user ${userInfo.userId}:`,
        error,
      );
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Failed to get friends presence',
        code: 'FETCH_ERROR',
      });
    }
  }

  @SubscribeMessage(PRESENCE_EVENT_PATTERNS.UPDATE_ONLINE_STATUS_VISIBILITY)
  async handleUpdateOnlineStatusVisibility(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { showOnlineStatus: boolean },
  ) {
    const userInfo = this.authenticatedUsers.get(client.id);

    if (!userInfo) {
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    const { showOnlineStatus } = data;

    if (typeof showOnlineStatus !== 'boolean') {
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'showOnlineStatus must be a boolean',
        code: 'INVALID_PARAMETER',
      });
      return;
    }

    try {
      await this.presenceService.updateOnlineStatusVisibility(
        userInfo.userId,
        showOnlineStatus,
      );

      client.emit(PRESENCE_EVENT_PATTERNS.ONLINE_STATUS_VISIBILITY_UPDATED, {
        showOnlineStatus,
        timestamp: new Date(),
      });

      this.logger.debug(
        `🔒 Updated online status visibility for ${userInfo.user.email}: ${showOnlineStatus}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update online status visibility for user ${userInfo.userId}:`,
        error,
      );
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Failed to update online status visibility',
        code: 'UPDATE_FAILED',
      });
    }
  }

  // ============================================================================
  // MESSAGING REAL-TIME HANDLERS
  // ============================================================================

  @SubscribeMessage(MESSAGE_SOCKET_PATTERNS.JOIN_CONVERSATION)
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userInfo = this.authenticatedUsers.get(client.id);

    if (!userInfo) {
      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_ERROR, {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    const { conversationId } = data;

    if (!conversationId) {
      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_ERROR, {
        message: 'Conversation ID is required',
        code: 'INVALID_CONVERSATION_ID',
      });
      return;
    }

    try {
      // Join the conversation room
      await client.join(`conversation:${conversationId}`);

      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_JOINED, {
        conversationId,
        timestamp: new Date(),
      });

      this.logger.debug(
        `💬 User ${userInfo.user.email} joined conversation ${conversationId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to join conversation ${conversationId} for user ${userInfo.userId}:`,
        error,
      );
      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_ERROR, {
        message: 'Failed to join conversation',
        code: 'JOIN_FAILED',
      });
    }
  }

  @SubscribeMessage(MESSAGE_SOCKET_PATTERNS.LEAVE_CONVERSATION)
  async handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userInfo = this.authenticatedUsers.get(client.id);

    if (!userInfo) {
      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_ERROR, {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    const { conversationId } = data;

    if (!conversationId) {
      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_ERROR, {
        message: 'Conversation ID is required',
        code: 'INVALID_CONVERSATION_ID',
      });
      return;
    }

    try {
      // Leave the conversation room
      await client.leave(`conversation:${conversationId}`);

      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_LEFT_NOTIFICATION, {
        conversationId,
        timestamp: new Date(),
      });

      this.logger.debug(
        `💬 User ${userInfo.user.email} left conversation ${conversationId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to leave conversation ${conversationId} for user ${userInfo.userId}:`,
        error,
      );
      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_ERROR, {
        message: 'Failed to leave conversation',
        code: 'LEAVE_FAILED',
      });
    }
  }

  @SubscribeMessage(MESSAGE_SOCKET_PATTERNS.TYPING_START)
  handleTypingStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userInfo = this.authenticatedUsers.get(client.id);

    if (!userInfo) {
      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_ERROR, {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    const { conversationId } = data;

    if (!conversationId) {
      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_ERROR, {
        message: 'Conversation ID is required',
        code: 'INVALID_CONVERSATION_ID',
      });
      return;
    }

    try {
      // Broadcast typing indicator to other participants in the conversation
      client
        .to(`conversation:${conversationId}`)
        .emit(MESSAGE_SOCKET_PATTERNS.TYPING_INDICATOR, {
          conversationId,
          userId: userInfo.userId,
          userName: this.getUserDisplayName(userInfo.user),
          isTyping: true,
          timestamp: new Date(),
        });

      this.logger.debug(
        `⌨️ User ${userInfo.user.email} started typing in conversation ${conversationId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to broadcast typing start for user ${userInfo.userId}:`,
        error,
      );
    }
  }

  @SubscribeMessage(MESSAGE_SOCKET_PATTERNS.TYPING_STOP)
  handleTypingStop(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userInfo = this.authenticatedUsers.get(client.id);

    if (!userInfo) {
      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_ERROR, {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    const { conversationId } = data;

    if (!conversationId) {
      client.emit(MESSAGE_SOCKET_PATTERNS.CONVERSATION_ERROR, {
        message: 'Conversation ID is required',
        code: 'INVALID_CONVERSATION_ID',
      });
      return;
    }

    try {
      // Broadcast typing stop indicator to other participants in the conversation
      client
        .to(`conversation:${conversationId}`)
        .emit(MESSAGE_SOCKET_PATTERNS.TYPING_INDICATOR, {
          conversationId,
          userId: userInfo.userId,
          userName: this.getUserDisplayName(userInfo.user),
          isTyping: false,
          timestamp: new Date(),
        });

      this.logger.debug(
        `⌨️ User ${userInfo.user.email} stopped typing in conversation ${conversationId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to broadcast typing stop for user ${userInfo.userId}:`,
        error,
      );
    }
  }

  /**
   * Emit message to conversation participants
   * This method is called by the social service when a message is sent
   */
  emitToConversation(
    conversationId: string,
    event: string,
    data: unknown,
  ): void {
    try {
      this.server.to(`conversation:${conversationId}`).emit(event, data);
      this.logger.debug(`📤 Sent '${event}' to conversation ${conversationId}`);
    } catch (error) {
      this.logger.error(
        `Failed to send message to conversation ${conversationId}:`,
        error,
      );
    }
  }

  /**
   * Handle social events from microservices (including messaging events)
   */
  emitSocialEvent(
    eventType: string,
    eventData: unknown,
    targetUserIds?: string[],
  ): void {
    try {
      if (targetUserIds && targetUserIds.length > 0) {
        // Send to specific users
        targetUserIds.forEach((userId) => {
          this.server.to(`user:${userId}`).emit(eventType, eventData);
        });
        this.logger.debug(
          `📤 Sent social event '${eventType}' to ${targetUserIds.length} users`,
        );
      } else {
        // Broadcast to all connected users
        this.server.emit(eventType, eventData);
        this.logger.debug(
          `📢 Broadcasted social event '${eventType}' to all users`,
        );
      }
    } catch (error) {
      this.logger.error(`Failed to emit social event '${eventType}':`, error);
    }
  }

  // ============================================================================
  // NOTIFICATION DELIVERY SYSTEM
  // ============================================================================

  /**
   * Handle client request for current unread count
   */
  @SubscribeMessage(NOTIFICATION_EVENT_PATTERNS.REQUEST_UNREAD_COUNT)
  handleRequestUnreadCount(@ConnectedSocket() client: Socket) {
    this.notificationHandler.handleRequestUnreadCount(client);
  }

  /**
   * Handle client marking notification as read
   */
  @SubscribeMessage(NOTIFICATION_EVENT_PATTERNS.MARK_NOTIFICATION_READ)
  handleMarkNotificationRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { notificationId: string },
  ) {
    this.notificationHandler.handleMarkNotificationRead(client, data);
  }

  /**
   * Deliver a single notification to a specific user
   * This method is called by external services (like notification service)
   */
  deliverNotificationToUser(request: NotificationDeliveryRequest): boolean {
    return this.notificationHandler.deliverNotificationToUser(request);
  }

  /**
   * Deliver multiple notifications to users
   */
  deliverBulkNotifications(request: BulkNotificationDeliveryRequest): {
    delivered: number;
    failed: number;
  } {
    return this.notificationHandler.deliverBulkNotifications(request);
  }

  /**
   * Update unread count for a specific user
   */
  updateUnreadCount(userId: string, count: number): boolean {
    return this.notificationHandler.updateUnreadCount(userId, count);
  }

  /**
   * Broadcast notification to all online users (for system announcements)
   */
  broadcastNotificationToAllUsers(notification: NotificationPayload): void {
    this.notificationHandler.broadcastNotificationToAllUsers(notification);
  }

  /**
   * Get notification delivery statistics
   */
  getNotificationDeliveryStats(): {
    totalConnections: number;
    authenticatedUsers: number;
  } {
    return this.notificationHandler.getNotificationDeliveryStats();
  }

  // ============================================================================
  // ENHANCED SERVER STATUS AND DEBUGGING
  // ============================================================================

  @SubscribeMessage(SYSTEM_EVENT_PATTERNS.GET_SERVER_STATUS)
  async handleServerStatus(@ConnectedSocket() client: Socket) {
    const userInfo = this.authenticatedUsers.get(client.id);
    const onlineUsers = await this.presenceService.getOnlineUsers();
    const presenceHealth = await this.presenceService.healthCheck();

    const status = {
      serverName: 'Circle of Friends Plus Socket Server',
      version: '1.0.0',
      uptime: process.uptime(),
      totalSocketConnections: this.connectedClients.size,
      authenticatedConnections: this.authenticatedUsers.size,
      uniqueOnlineUsers: onlineUsers.length,
      totalActiveConnections: presenceHealth.totalActiveConnections,
      presenceServiceHealthy: presenceHealth.healthy,
      redisConnected: presenceHealth.redisConnected,
      yourClientId: client.id,
      authenticatedAs: userInfo?.user.email ?? 'Not authenticated',
      timestamp: new Date(),
      environment: process.env.NODE_ENV ?? 'development',
    };

    this.logger.debug(
      `📊 Status request from ${userInfo?.user.email ?? 'Unknown'} (${client.id})`,
    );

    client.emit(SYSTEM_EVENT_PATTERNS.SERVER_STATUS, status);
  }

  @SubscribeMessage(PRESENCE_EVENT_PATTERNS.GET_ONLINE_USERS)
  async handleGetOnlineUsers(@ConnectedSocket() client: Socket) {
    const userInfo = this.authenticatedUsers.get(client.id);

    if (!userInfo) {
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    try {
      const onlineUsers = await this.presenceService.getOnlineUsers();

      client.emit(PRESENCE_EVENT_PATTERNS.ONLINE_USERS, {
        totalCount: onlineUsers.length,
        users: onlineUsers.map((user) => ({
          userId: user.userId,
          email: user.email,
          status: user.status,
          activityStatus: user.activityStatus,
          lastActiveAt: user.lastActiveAt,
          connectedAt: user.connectedAt,
        })),
        timestamp: new Date(),
      });

      this.logger.debug(
        `👥 Online users request from ${userInfo.user.email} - found ${onlineUsers.length} users`,
      );
    } catch (error) {
      this.logger.error('Error fetching online users:', error);
      client.emit(SYSTEM_EVENT_PATTERNS.ERROR, {
        message: 'Failed to fetch online users',
        code: 'FETCH_ERROR',
      });
    }
  }

  // ============================================================================
  // UTILITY METHODS - ENHANCED WITH PRESENCE
  // ============================================================================

  /**
   * Get total number of connected clients
   */
  getTotalConnections(): number {
    return this.connectedClients.size;
  }

  /**
   * Get all connected client IDs
   */
  getConnectedClientIds(): string[] {
    return Array.from(this.connectedClients.keys());
  }

  /**
   * Check if a client is connected
   */
  isClientConnected(clientId: string): boolean {
    return this.connectedClients.has(clientId);
  }

  /**
   * Get total online users from presence service
   */
  async getTotalOnlineUsers(): Promise<number> {
    const onlineUsers = await this.presenceService.getOnlineUsers();
    return onlineUsers.length;
  }

  /**
   * Send message to specific user by userId
   */
  sendToUser(userId: string, event: string, data: unknown): boolean {
    try {
      // Send to user's room
      this.server.to(`user:${userId}`).emit(event, data);
      this.logger.debug(`📤 Sent '${event}' to user ${userId}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send message to user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Send message to multiple users by their user IDs
   */
  emitToUsers(event: string, data: unknown, userIds: string[]): void {
    try {
      userIds.forEach((userId) => {
        this.server.to(`user:${userId}`).emit(event, data);
      });
      this.logger.debug(`📤 Sent '${event}' to ${userIds.length} users`);
    } catch (error) {
      this.logger.error(`Failed to send message to users:`, error);
    }
  }

  /**
   * Broadcast message to all authenticated users
   */
  broadcastToAllUsers(event: string, data: unknown): void {
    try {
      this.server.emit(event, data);
      this.logger.debug(`📢 Broadcasted '${event}' to all users`);
    } catch (error) {
      this.logger.error(`Failed to broadcast message:`, error);
    }
  }
}
