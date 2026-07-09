# Socket System Guide

## Table of Contents
- [Overview](#overview)
- [Architecture](#architecture)
- [User Presence Implementation](#user-presence-implementation)
- [Redis Integration](#redis-integration)
- [Step-by-Step Tutorials](#step-by-step-tutorials)
- [Backend Implementation](#backend-implementation)
- [Frontend Implementation](#frontend-implementation)
- [Adding New Functionality](#adding-new-functionality)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)
- [API Reference](#api-reference)

## Overview

The Circle of Friends Plus socket system provides real-time communication with advanced features:

- **JWT Authentication**: Secure socket connections with token validation
- **Advanced User Presence**: Multi-connection tracking with Redis persistence
- **Friend-Based Notifications**: Privacy-aware presence sharing
- **Redis Scaling**: Horizontally scalable with Redis backend
- **Type Safety**: Full TypeScript support across frontend and backend
- **Error Handling**: Comprehensive error management and recovery

### Key Features
- Real-time user presence tracking with multi-connection support
- Activity status management (active, idle, typing, away)
- Friend-based presence notifications with privacy controls
- Redis-powered scaling and persistence
- Automatic reconnection with exponential backoff
- Cross-session presence persistence
- Multiple browser tab/device support per user

## Architecture

```mermaid
graph TD
    A[Frontend - useSocket Hook] --> A1[useSocketConnection]
    A --> A2[useSocketPresence]
    A --> A3[useSocketNotifications]
    A --> A4[useSocketEvents]
    A1 --> B[Socket.IO Client]
    B --> C[API Gateway]
    C --> D[Socket Service]
    D --> E[JWT Authentication]
    D --> F[UserPresenceService]
    F --> G[Redis]
    D --> H[Socket Gateway]
    H --> I[Real-time Events]

    J[Other Microservices] --> K[Socket Service]
    K --> L[Friend Notifications]

    G --> M[Redis Sets: users:online]
    G --> N[Redis Sets: user:sockets:userId]
    G --> O[Redis Hash: user:presence:userId]
    G --> P[Redis Hash: socket:user:socketId]
```

### Components Overview

| Component | Purpose | Location |
|-----------|---------|----------|
| **Socket Service** | Main WebSocket server | `apps/socket-service/` |
| **UserPresenceService** | Advanced presence tracking | `apps/socket-service/src/presence/` |
| **SocketGateway** | WebSocket event handlers | `apps/socket-service/src/socket/` |
| **useSocket Hook** | Main orchestrator hook | `front/src/hooks/useSocket.ts` |
| **useSocketConnection** | Connection management | `front/src/hooks/socket/useSocketConnection.ts` |
| **useSocketPresence** | Presence tracking | `front/src/hooks/socket/useSocketPresence.ts` |
| **useSocketNotifications** | Real-time notifications | `front/src/hooks/socket/useSocketNotifications.ts` |
| **useSocketEvents** | Basic/testing events | `front/src/hooks/socket/useSocketEvents.ts` |
| **Socket Types** | Shared types and interfaces | `front/src/hooks/socket/types.ts` |
| **SocketProvider** | Auto-connection provider | `front/src/providers/SocketProvider.tsx` |

### Frontend Architecture: Feature-Based Design

The frontend socket system uses a modern feature-based architecture that provides significant benefits over monolithic approaches:

#### Benefits of Feature-Based Architecture

1. **Separation of Concerns**: Each hook handles a single responsibility (connection, presence, notifications, events)
2. **Maintainability**: Changes to one feature don't affect others
3. **Testability**: Individual features can be unit tested independently
4. **Reusability**: Feature hooks can be used in isolation when needed
5. **Scalability**: New features can be added as separate hooks
6. **Code Organization**: Clear structure that's easy to navigate

#### Hook Orchestration

The main `useSocket` hook acts as an orchestrator that combines all feature hooks while maintaining backward compatibility:

```typescript
// Main hook orchestrates feature hooks
const connectionHook = useSocketConnection();        // Core connection
const presenceHook = useSocketPresence(connectionHook);   // Presence tracking
const notificationsHook = useSocketNotifications(connectionHook); // Notifications
const eventsHook = useSocketEvents(connectionHook);      // Basic events

// Returns unified interface for backward compatibility
return { socket, status, presence, notifications, ... };
```

## User Presence Implementation

Our user presence system handles the complex challenge of tracking users across multiple connections (tabs, devices) while providing accurate online/offline status.

### Core Challenge: Multiple Connections Per User

**Problem**: A user with 5 browser tabs creates 5 socket connections. Traditional systems would show the user as offline when closing just one tab.

**Our Solution**: Track all connections per user and only set them offline when **all** connections are closed.

### Implementation Architecture

```
Redis Data Structure:
├── users:online (SET)           # All currently online user IDs
├── user:sockets:${userId} (SET) # All socket IDs for a specific user
├── user:presence:${userId}      # Detailed presence data for user
└── socket:user:${socketId}      # Socket-to-user mapping
```

### Code Implementation

#### 1. Setting User Online (UserPresenceService)

```typescript
// apps/socket-service/src/presence/user-presence.service.ts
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
    const wasOnline = previousPresence?.status === 'online';

    // Create comprehensive presence data
    const presenceData: UserPresenceData = {
      userId,
      email: userInfo.email,
      socketId,
      status: 'online',
      activityStatus: UserActivityStatus.ACTIVE,
      lastActiveAt: new Date().toISOString(),
      connectedAt: new Date().toISOString(),
      deviceInfo: {
        userAgent: userInfo.userAgent ?? 'Unknown',
        ipAddress: userInfo.ipAddress ?? 'Unknown',
      },
      showOnlineStatus,
    };

    // Store in Redis with extended data
    await this.storeUserPresence(userId, presenceData);

    // Add to online users set
    await this.redisService.getClient().sadd('users:online', userId);

    // 🔑 KEY FEATURE: Track this socket connection for the user
    await this.redisService.getClient().sadd(`user:sockets:${userId}`, socketId);

    // Store socket-to-user mapping for quick lookups
    await this.redisService.getClient().setex(`socket:user:${socketId}`, 1800, userId);

    // Only emit presence change event if user wasn't already online
    if (!wasOnline) {
      return {
        userId,
        email: userInfo.email,
        status: 'online',
        activityStatus: UserActivityStatus.ACTIVE,
        timestamp: new Date(),
        previousStatus: previousPresence?.status ?? 'offline',
      };
    }

    return null; // User was already online, no event needed
  } catch (error) {
    this.logger.error(`Failed to set user ${userId} online:`, error);
    return null;
  }
}
```

#### 2. Setting User Offline (Smart Logic)

```typescript
// apps/socket-service/src/presence/user-presence.service.ts
async setUserOffline(
  userId: string,
  socketId: string,
): Promise<PresenceChangeEvent | null> {
  try {
    const currentPresence = await this.getUserPresence(userId);
    if (!currentPresence) return null;

    const wasOnline = currentPresence.status === 'online';

    // 🔑 KEY FEATURE: Remove this socket from user's socket set
    await this.redisService.getClient().srem(`user:sockets:${userId}`, socketId);

    // Check if user has any other active connections
    const remainingConnections = await this.redisService.getClient().smembers(`user:sockets:${userId}`);

    // Remove socket mapping
    await this.redisService.getClient().del(`socket:user:${socketId}`);

    // 🎯 SMART LOGIC: Only set user offline if NO connections remain
    if (remainingConnections.length === 0) {
      // Update presence data for offline status
      const offlinePresenceData = {
        ...currentPresence,
        status: 'offline',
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

      // Return presence change event
      if (wasOnline) {
        return {
          userId,
          email: currentPresence.email,
          status: 'offline',
          activityStatus: UserActivityStatus.AWAY,
          timestamp: new Date(),
          previousStatus: 'online',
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
```

#### 3. Connection Handling in Gateway

```typescript
// apps/socket-service/src/socket/socket.gateway.ts
async handleConnection(client: Socket) {
  const clientId = client.id;
  const userAgent = client.handshake.headers['user-agent'] ?? 'Unknown';
  const ipAddress = client.handshake.address ?? 'Unknown';

  try {
    // JWT Authentication
    const user = await this.jwtGuard.validateToken(client);
    if (!user) {
      client.emit('auth_error', {
        message: 'Authentication required: Invalid or missing JWT token',
        code: 'AUTH_FAILED',
        timestamp: new Date(),
      });
      client.disconnect(true);
      return;
    }

    const userId = user.sub;

    // Store in memory for fast access
    this.authenticatedUsers.set(clientId, {
      userId,
      socketId: clientId,
      user,
      connectedAt: new Date(),
    });

    // 🚀 USE PRESENCE SERVICE: Set user online
    const presenceEvent = await this.presenceService.setUserOnline(userId, clientId, {
      email: user.email,
      roles: user.roles,
      userAgent,
      ipAddress,
    });

    // Get user's connection count for debugging
    const userConnectionCount = await this.presenceService.getUserConnectionCount(userId);

    this.logger.log(`✅ User authenticated: ${user.email} (${userId}) - socket: ${clientId}`);
    this.logger.debug(`  This user's connections: ${userConnectionCount}`);

    // Join user to their personal room for targeted notifications
    await client.join(`user:${userId}`);

    // Send welcome message
    client.emit('connection_established', {
      message: `Welcome back, ${user.email}! 🎉`,
      user: { id: userId, email: user.email, roles: user.roles },
      clientId,
      timestamp: new Date(),
    });

    // 🎯 NOTIFY FRIENDS: Only if user status actually changed to online
    if (presenceEvent) {
      await this.presenceService.notifyFriendsOfPresenceChange(
        presenceEvent,
        (event, data, userIds) => this.emitToUsers(event, data, userIds),
      );
    }

  } catch (error) {
    this.logger.error(`💥 Connection error for ${clientId}:`, error);
    client.disconnect(true);
  }
}

async handleDisconnect(client: Socket) {
  const clientId = client.id;
  const userInfo = this.authenticatedUsers.get(clientId);

  if (userInfo) {
    const userId = userInfo.userId;

    // Clean up memory
    this.authenticatedUsers.delete(clientId);

    // 🚀 USE PRESENCE SERVICE: Set user offline (smart logic)
    const presenceEvent = await this.presenceService.setUserOffline(userId, clientId);

    // 🎯 NOTIFY FRIENDS: Only if user actually went offline
    if (presenceEvent) {
      await this.presenceService.notifyFriendsOfPresenceChange(
        presenceEvent,
        (event, data, userIds) => this.emitToUsers(event, data, userIds),
      );
    }
  }
}
```

### Presence Data Structure

```typescript
// libs/common/src/interfaces/socket-events.interface.ts
export interface UserPresenceData {
  userId: string;
  email: string;
  socketId: string;
  status: 'online' | 'offline';
  activityStatus: UserActivityStatus;
  lastActiveAt: string;
  connectedAt?: string;
  disconnectedAt?: string;
  deviceInfo?: {
    userAgent: string;
    ipAddress: string;
  };
  showOnlineStatus: boolean; // Privacy setting
}

export enum UserActivityStatus {
  ACTIVE = 'active',
  IDLE = 'idle',
  TYPING = 'typing',
  AWAY = 'away',
}
```

## Redis Integration

Redis serves as the backbone of our socket system, providing persistence, scaling, and efficient data operations.

### Redis Data Patterns

#### 1. Online Users Tracking

```typescript
// Set of all currently online user IDs
SET users:online
  -> "user-id-1"
  -> "user-id-2"
  -> "user-id-3"

// Usage in code:
await this.redisService.getClient().sadd('users:online', userId);
await this.redisService.getClient().srem('users:online', userId);
const onlineUsers = await this.redisService.getClient().smembers('users:online');
```

#### 2. User Connection Tracking

```typescript
// Set of socket IDs for each user (supports multiple connections)
SET user:sockets:user-id-1
  -> "socket-abc123"
  -> "socket-def456"
  -> "socket-ghi789"

// Usage in code:
await this.redisService.getClient().sadd(`user:sockets:${userId}`, socketId);
await this.redisService.getClient().srem(`user:sockets:${userId}`, socketId);
const userSockets = await this.redisService.getClient().smembers(`user:sockets:${userId}`);
```

#### 3. Socket-to-User Mapping

```typescript
// Quick lookup: socket ID -> user ID
STRING socket:user:socket-abc123 = "user-id-1"

// Usage in code:
await this.redisService.getClient().setex(`socket:user:${socketId}`, 1800, userId);
const userId = await this.redisService.getClient().get(`socket:user:${socketId}`);
```

#### 4. Detailed Presence Data

```typescript
// Comprehensive user presence information
STRING user:presence:user-id-1 = JSON.stringify({
  userId: "user-id-1",
  email: "user@example.com",
  socketId: "socket-abc123",
  status: "online",
  activityStatus: "active",
  lastActiveAt: "2024-01-15T10:30:00Z",
  connectedAt: "2024-01-15T10:25:00Z",
  deviceInfo: {
    userAgent: "Chrome/120.0.0.0",
    ipAddress: "192.168.1.100"
  },
  showOnlineStatus: true
})

// Usage in code:
await this.redisService.getClient().setex(
  `user:presence:${userId}`,
  ttlSeconds,
  JSON.stringify(presenceData)
);
```

### Redis Service Implementation

```typescript
// apps/socket-service/src/redis/redis.service.ts
@Injectable()
export class RedisService {
  private redis: Redis;

  constructor(
    @Inject('REDIS_CLIENT') private readonly redisClient: Redis,
  ) {
    this.redis = redisClient;
  }

  // Basic Redis operations
  async setUserOnline(userId: string, socketId: string, userInfo: any): Promise<void> {
    const pipeline = this.redis.pipeline();

    // Add to online users
    pipeline.sadd('users:online', userId);

    // Track socket for user
    pipeline.sadd(`user:sockets:${userId}`, socketId);

    // Socket-to-user mapping
    pipeline.setex(`socket:user:${socketId}`, 1800, userId);

    // Store presence data
    pipeline.setex(
      `user:presence:${userId}`,
      1800,
      JSON.stringify({
        userId,
        socketId,
        status: 'online',
        lastActiveAt: new Date().toISOString(),
        ...userInfo
      })
    );

    await pipeline.exec();
  }

  async setUserOffline(userId: string, socketId: string): Promise<boolean> {
    // Remove socket from user's set
    await this.redis.srem(`user:sockets:${userId}`, socketId);

    // Check remaining connections
    const remainingConnections = await this.redis.smembers(`user:sockets:${userId}`);

    if (remainingConnections.length === 0) {
      // No more connections - set user offline
      const pipeline = this.redis.pipeline();

      pipeline.srem('users:online', userId);
      pipeline.del(`user:sockets:${userId}`);
      pipeline.setex(
        `user:presence:${userId}`,
        86400, // 24 hours for "last seen"
        JSON.stringify({
          userId,
          status: 'offline',
          lastActiveAt: new Date().toISOString(),
          disconnectedAt: new Date().toISOString(),
        })
      );

      await pipeline.exec();
      return true; // User went offline
    }

    // Clean up socket mapping
    await this.redis.del(`socket:user:${socketId}`);
    return false; // User still has other connections
  }

  async getOnlineUsers(): Promise<string[]> {
    return await this.redis.smembers('users:online');
  }

  async getUserConnectionCount(userId: string): Promise<number> {
    const connections = await this.redis.smembers(`user:sockets:${userId}`);
    return connections.length;
  }

  // Caching utilities
  async setCache<T>(key: string, value: T, ttlSeconds = 3600): Promise<void> {
    await this.redis.setex(key, ttlSeconds, JSON.stringify(value));
  }

  async getCache<T>(key: string): Promise<T | null> {
    const data = await this.redis.get(key);
    return data ? JSON.parse(data) as T : null;
  }

  // Pub/Sub for inter-service communication
  async publish(channel: string, message: any): Promise<void> {
    await this.redis.publish(channel, JSON.stringify(message));
  }

  async subscribe(channel: string, callback: (message: any) => void): Promise<void> {
    const subscriber = this.redis.duplicate();
    await subscriber.subscribe(channel);

    subscriber.on('message', (receivedChannel, message) => {
      if (receivedChannel === channel) {
        try {
          const parsedMessage = JSON.parse(message);
          callback(parsedMessage);
        } catch (error) {
          console.error('Failed to parse Redis message:', error);
        }
      }
    });
  }

  getClient(): Redis {
    return this.redis;
  }

  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.redis.ping();
      return result === 'PONG';
    } catch (error) {
      return false;
    }
  }
}
```

### Redis Configuration

```typescript
// apps/socket-service/src/redis/redis.module.ts
@Global()
@Module({
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: (configService: ConfigService): Redis => {
        const redis = new Redis({
          host: configService.get('socket.redis.host'),
          port: configService.get('socket.redis.port'),
          password: configService.get('socket.redis.password'),
          retryDelayOnFailover: 100,
          enableReadyCheck: false,
          maxRetriesPerRequest: null,
        });

        redis.on('connect', () => {
          console.log('✅ Connected to Redis');
        });

        redis.on('ready', () => {
          console.log('🚀 Redis is ready');
        });

        redis.on('error', (error) => {
          console.error('❌ Redis connection error:', error);
        });

        redis.on('close', () => {
          console.log('🔌 Redis connection closed');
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
```

## Step-by-Step Tutorials

### Tutorial 1: Backend Socket Event Handler

**Goal**: Create a new socket event that sends a message to specific users.

#### Step 1: Define the Event Interface

```typescript
// libs/common/src/interfaces/socket-events.interface.ts
export enum SocketEvents {
  // Add your new event
  SEND_DIRECT_MESSAGE = 'send_direct_message',
  DIRECT_MESSAGE_RECEIVED = 'direct_message_received',
}

export interface DirectMessagePayload {
  messageId: string;
  fromUserId: string;
  toUserId: string;
  message: string;
  timestamp: Date;
}
```

#### Step 2: Create the Backend Handler

```typescript
// apps/socket-service/src/socket/socket.gateway.ts
@SubscribeMessage('send_direct_message')
async handleSendDirectMessage(
  @ConnectedSocket() client: Socket,
  @MessageBody() data: { toUserId: string; message: string },
) {
  // 1. Authenticate the sender
  const userInfo = this.authenticatedUsers.get(client.id);
  if (!userInfo) {
    client.emit('error', {
      message: 'Authentication required',
      code: 'AUTH_REQUIRED',
    });
    return;
  }

  // 2. Validate input
  if (!data.toUserId || !data.message || data.message.length > 1000) {
    client.emit('error', {
      message: 'Invalid message data',
      code: 'INVALID_DATA',
    });
    return;
  }

  try {
    // 3. Create message data
    const messageData: DirectMessagePayload = {
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      fromUserId: userInfo.userId,
      toUserId: data.toUserId,
      message: data.message,
      timestamp: new Date(),
    };

    // 4. Send to recipient (if online)
    this.sendToUser(data.toUserId, SocketEvents.DIRECT_MESSAGE_RECEIVED, {
      messageId: messageData.messageId,
      fromUser: {
        id: userInfo.userId,
        email: userInfo.user.email,
      },
      message: data.message,
      timestamp: messageData.timestamp,
    });

    // 5. Confirm to sender
    client.emit('message_sent_confirmation', {
      messageId: messageData.messageId,
      status: 'delivered',
      timestamp: new Date(),
    });

    // 6. Log the event
    this.logger.log(
      `📬 Direct message sent: ${userInfo.user.email} -> ${data.toUserId}`,
    );

  } catch (error) {
    this.logger.error('Failed to send direct message:', error);
    client.emit('error', {
      message: 'Failed to send message',
      code: 'SEND_FAILED',
    });
  }
}

// Utility method to send to specific user
private sendToUser(userId: string, event: string, data: any): void {
  this.server.to(`user:${userId}`).emit(event, data);
}
```

#### Step 3: Test the Backend

```bash
# Start the socket service
pnpm run start:socket

# Test with a WebSocket client or the frontend
```

### Tutorial 2: Frontend Socket Integration

**Goal**: Connect to sockets, send messages, and handle real-time updates.

#### Step 1: Use the Socket Hook

```typescript
// components/DirectMessageComponent.tsx
'use client';

import { useSocket } from '@/hooks/useSocket';
import { useState, useEffect } from 'react';

interface DirectMessage {
  messageId: string;
  fromUser: { id: string; email: string };
  message: string;
  timestamp: Date;
}

export function DirectMessageComponent() {
  const { socket, status, emit } = useSocket();
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [recipientId, setRecipientId] = useState('');

  // Step 2: Listen for incoming messages
  useEffect(() => {
    if (!socket) return;

    const handleDirectMessage = (data: DirectMessage) => {
      setMessages(prev => [...prev, data]);
      console.log('📬 Received direct message:', data);
    };

    const handleMessageConfirmation = (data: any) => {
      console.log('✅ Message sent:', data);
    };

    // Subscribe to events
    socket.on('direct_message_received', handleDirectMessage);
    socket.on('message_sent_confirmation', handleMessageConfirmation);

    // Cleanup on unmount
    return () => {
      socket.off('direct_message_received', handleDirectMessage);
      socket.off('message_sent_confirmation', handleMessageConfirmation);
    };
  }, [socket]);

  // Step 3: Send message function
  const sendMessage = () => {
    if (!status.connected || !newMessage.trim() || !recipientId) {
      console.warn('Cannot send message - check connection and input');
      return;
    }

    emit('send_direct_message', {
      toUserId: recipientId,
      message: newMessage.trim(),
    });

    setNewMessage(''); // Clear input
  };

  return (
    <div className="p-4">
      <h2>Direct Messages</h2>

      {/* Connection Status */}
      <div className="mb-4">
        Status: {status.connected ? '✅ Connected' : '❌ Disconnected'}
      </div>

      {/* Message List */}
      <div className="mb-4 h-64 overflow-y-auto border p-2">
        {messages.map((msg) => (
          <div key={msg.messageId} className="mb-2 p-2 bg-gray-100 rounded">
            <strong>{msg.fromUser.email}:</strong> {msg.message}
            <div className="text-xs text-gray-500">
              {new Date(msg.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ))}
      </div>

      {/* Send Message Form */}
      <div className="space-y-2">
        <input
          type="text"
          placeholder="Recipient User ID"
          value={recipientId}
          onChange={(e) => setRecipientId(e.target.value)}
          className="w-full p-2 border rounded"
        />
        <input
          type="text"
          placeholder="Type your message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          className="w-full p-2 border rounded"
        />
        <button
          onClick={sendMessage}
          disabled={!status.connected || !newMessage.trim() || !recipientId}
          className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50"
        >
          Send Message
        </button>
      </div>
    </div>
  );
}
```

#### Step 2: Auto-Connection with Provider

```typescript
// app/layout.tsx or specific layout
import { SocketProvider } from '@/providers/SocketProvider';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SocketProvider showNotifications={true}>
      {children}
    </SocketProvider>
  );
}
```

#### Step 3: Advanced Socket Usage

You can create advanced socket hooks using either the main useSocket hook (backward compatible) or by creating new feature hooks:

**Option A: Using main useSocket hook (backward compatible)**

```typescript
// hooks/useAdvancedSocket.ts
import { useSocket } from '@/hooks/useSocket';
import { useEffect, useState } from 'react';

export function useAdvancedSocket() {
  const socket = useSocket();
  const [typingUsers, setTypingUsers] = useState<string[]>([]);

  // Typing indicator
  const startTyping = (chatId: string) => {
    socket.emit('typing_start', { chatId });
  };

  const stopTyping = (chatId: string) => {
    socket.emit('typing_stop', { chatId });
  };

  // Listen for typing events
  useEffect(() => {
    if (!socket.socket) return;

    const handleUserTyping = (data: { userId: string; email: string }) => {
      setTypingUsers(prev => {
        if (!prev.includes(data.email)) {
          return [...prev, data.email];
        }
        return prev;
      });

      // Remove after 3 seconds
      setTimeout(() => {
        setTypingUsers(prev => prev.filter(email => email !== data.email));
      }, 3000);
    };

    socket.socket.on('user_typing', handleUserTyping);

    return () => {
      socket.socket.off('user_typing', handleUserTyping);
    };
  }, [socket.socket]);

  return {
    ...socket,
    typingUsers,
    startTyping,
    stopTyping,
  };
}
```

**Option B: Create a dedicated typing feature hook**

```typescript
// hooks/socket/useSocketTyping.ts
import { useCallback, useEffect, useState } from 'react';
import { BaseSocketContext } from './types';

export function useSocketTyping(socketContext: BaseSocketContext) {
  const { socket, emit, on, off } = socketContext;
  const [typingUsers, setTypingUsers] = useState<string[]>([]);

  const startTyping = useCallback((chatId: string) => {
    emit('typing_start', { chatId });
  }, [emit]);

  const stopTyping = useCallback((chatId: string) => {
    emit('typing_stop', { chatId });
  }, [emit]);

  useEffect(() => {
    if (!socket) return;

    const handleUserTyping = (data: { userId: string; email: string }) => {
      setTypingUsers(prev => {
        if (!prev.includes(data.email)) {
          return [...prev, data.email];
        }
        return prev;
      });

      setTimeout(() => {
        setTypingUsers(prev => prev.filter(email => email !== data.email));
      }, 3000);
    };

    on('user_typing', (...args) => handleUserTyping(args[0] as { userId: string; email: string }));

    return () => {
      off('user_typing');
    };
  }, [socket, on, off]);

  return {
    typingUsers,
    startTyping,
    stopTyping,
  };
}
```

### Tutorial 3: Redis Data Operations

**Goal**: Use Redis for caching, pub/sub, and data persistence.

#### Step 1: Basic Redis Operations

```typescript
// services/chat.service.ts
@Injectable()
export class ChatService {
  constructor(private readonly redisService: RedisService) {}

  // Cache recent messages
  async cacheRecentMessages(chatId: string, messages: any[]): Promise<void> {
    const cacheKey = `chat:recent:${chatId}`;
    await this.redisService.setCache(cacheKey, messages, 3600); // 1 hour
  }

  async getRecentMessages(chatId: string): Promise<any[] | null> {
    const cacheKey = `chat:recent:${chatId}`;
    return await this.redisService.getCache<any[]>(cacheKey);
  }

  // Track active chat participants
  async addChatParticipant(chatId: string, userId: string): Promise<void> {
    await this.redisService.getClient().sadd(`chat:participants:${chatId}`, userId);
    await this.redisService.getClient().expire(`chat:participants:${chatId}`, 3600);
  }

  async getChatParticipants(chatId: string): Promise<string[]> {
    return await this.redisService.getClient().smembers(`chat:participants:${chatId}`);
  }

  async removeChatParticipant(chatId: string, userId: string): Promise<void> {
    await this.redisService.getClient().srem(`chat:participants:${chatId}`, userId);
  }
}
```

#### Step 2: Pub/Sub for Inter-Service Communication

```typescript
// services/notification.service.ts
@Injectable()
export class NotificationService implements OnModuleInit {
  constructor(private readonly redisService: RedisService) {}

  async onModuleInit() {
    // Subscribe to notification events
    await this.redisService.subscribe('user.notifications', (message) => {
      this.handleNotification(message);
    });
  }

  // Send notification via Redis pub/sub
  async sendNotification(userId: string, notification: any): Promise<void> {
    await this.redisService.publish('user.notifications', {
      userId,
      notification,
      timestamp: new Date(),
    });
  }

  private handleNotification(message: any): void {
    // Handle received notification
    console.log('📢 Received notification:', message);

    // Forward to WebSocket if user is connected
    // this.socketGateway.sendToUser(message.userId, 'notification', message.notification);
  }
}
```

#### Step 3: Advanced Redis Patterns

```typescript
// services/analytics.service.ts
@Injectable()
export class AnalyticsService {
  constructor(private readonly redisService: RedisService) {}

  // Real-time counters
  async incrementMessageCount(userId: string): Promise<number> {
    const key = `user:message_count:${userId}`;
    return await this.redisService.getClient().incr(key);
  }

  async getMessageCount(userId: string): Promise<number> {
    const key = `user:message_count:${userId}`;
    const count = await this.redisService.getClient().get(key);
    return parseInt(count || '0', 10);
  }

  // Rate limiting
  async checkRateLimit(userId: string, limit = 100, windowSeconds = 3600): Promise<boolean> {
    const key = `rate_limit:${userId}`;
    const current = await this.redisService.getClient().incr(key);

    if (current === 1) {
      await this.redisService.getClient().expire(key, windowSeconds);
    }

    return current <= limit;
  }

  // Leaderboards
  async updateUserScore(userId: string, score: number): Promise<void> {
    await this.redisService.getClient().zadd('user:scores', score, userId);
  }

  async getTopUsers(limit = 10): Promise<Array<{ userId: string; score: number }>> {
    const results = await this.redisService.getClient().zrevrange(
      'user:scores',
      0,
      limit - 1,
      'WITHSCORES'
    );

    const leaderboard = [];
    for (let i = 0; i < results.length; i += 2) {
      leaderboard.push({
        userId: results[i],
        score: parseInt(results[i + 1], 10),
      });
    }

    return leaderboard;
  }

  // Session tracking
  async trackUserSession(userId: string, sessionData: any): Promise<void> {
    const sessionKey = `session:${userId}:${Date.now()}`;
    await this.redisService.setCache(sessionKey, sessionData, 86400); // 24 hours

    // Add to user's session list
    await this.redisService.getClient().lpush(`user:sessions:${userId}`, sessionKey);
    await this.redisService.getClient().ltrim(`user:sessions:${userId}`, 0, 99); // Keep last 100
  }

  async getUserSessions(userId: string): Promise<any[]> {
    const sessionKeys = await this.redisService.getClient().lrange(`user:sessions:${userId}`, 0, -1);
    const sessions = [];

    for (const key of sessionKeys) {
      const session = await this.redisService.getCache(key);
      if (session) {
        sessions.push(session);
      }
    }

    return sessions;
  }
}
```

## Backend Implementation

### Socket Service Structure

```
apps/socket-service/
├── src/
│   ├── auth/
│   │   └── socket-jwt.guard.ts          # JWT authentication for sockets
│   ├── presence/
│   │   ├── user-presence.service.ts     # Advanced presence tracking
│   │   └── presence.module.ts           # Presence module
│   ├── redis/
│   │   ├── redis.service.ts             # Redis operations
│   │   └── redis.module.ts              # Redis configuration
│   ├── socket/
│   │   ├── socket.gateway.ts            # WebSocket event handlers
│   │   └── socket.module.ts             # Socket module configuration
│   └── main.ts                          # Hybrid HTTP/TCP application
└── .env.development                     # Environment configuration
```

### Creating New Socket Events

#### 1. Define Event in Common Types

Add your event to `libs/common/src/interfaces/socket-events.interface.ts`:

```typescript
export enum SocketEvents {
  // Existing events...
  MY_NEW_EVENT = 'my_new_event',
}

export interface MyNewEventPayload {
  userId: string;
  data: string;
  timestamp: Date;
}

// Add to payload map
export type SocketEventPayloadMap = {
  // Existing events...
  [SocketEvents.MY_NEW_EVENT]: MyNewEventPayload;
};
```

#### 2. Add Backend Handler

In `apps/socket-service/src/socket/socket.gateway.ts`:

```typescript
@SubscribeMessage('my_new_event')
async handleMyNewEvent(
  @ConnectedSocket() client: Socket,
  @MessageBody() data: { message: string },
) {
  const userInfo = this.authenticatedUsers.get(client.id);

  if (!userInfo) {
    client.emit('error', {
      message: 'Authentication required',
      code: 'AUTH_REQUIRED',
    });
    return;
  }

  try {
    // Your logic here
    const result = await this.processMyEvent(data, userInfo.userId);

    // Respond to sender
    client.emit('my_new_event_response', {
      success: true,
      result,
      timestamp: new Date(),
    });

    // Optionally notify friends
    const friendIds = await this.presenceService.getFriendsToNotify(userInfo.userId);
    this.emitToUsers('friend_notification', {
      type: 'my_new_event',
      fromUser: userInfo.user.email,
      data: result,
    }, friendIds);

    this.logger.debug(`✅ Processed my_new_event for user ${userInfo.user.email}`);
  } catch (error) {
    this.logger.error(`Failed to process my_new_event:`, error);
    client.emit('error', {
      message: 'Failed to process event',
      code: 'PROCESSING_ERROR',
    });
  }
}

private async processMyEvent(data: any, userId: string) {
  // Your business logic here
  return { processed: true, userId, data };
}
```

#### 3. Update Frontend Hook (Optional)

With the new feature-based architecture, you have several options for adding new functionality:

**Option A: Extend an existing feature hook**

```typescript
// Add to useSocketEvents.ts if it's a basic event
const sendMyNewEvent = useCallback((message: string) => {
  emit('my_new_event', { message });
}, [emit]);

return {
  sendHello,
  sendPing,
  getServerStatus,
  sendMyNewEvent, // New method
};
```

**Option B: Create a new feature hook**

```typescript
// Create front/src/hooks/socket/useSocketCustomFeature.ts
export function useSocketCustomFeature(socketContext: BaseSocketContext) {
  const { emit, on, off } = socketContext;

  const sendMyNewEvent = useCallback((message: string) => {
    emit('my_new_event', { message });
  }, [emit]);

  return { sendMyNewEvent };
}

// Update main useSocket.ts
const customHook = useSocketCustomFeature(connectionHook);

return {
  // Existing properties...
  sendMyNewEvent: customHook.sendMyNewEvent,
};
```

**Option C: Use the event directly in components**

```typescript
// In your component
const { emit } = useSocket();

const handleMyEvent = () => {
  emit('my_new_event', { message: 'Hello' });
};
```

### Service Integration

To send socket events from other microservices:

```typescript
// In any microservice
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class SomeService {
  constructor(
    @Inject('SOCKET_SERVICE') private socketClient: ClientProxy,
  ) {}

  async notifyUser(userId: string, event: string, data: any) {
    // Send to socket service
    return this.socketClient.emit('socket_broadcast', {
      userIds: [userId],
      event,
      data,
    });
  }
}
```

## Frontend Implementation

### Feature-Based Architecture

The frontend socket system is now organized using a feature-based architecture for better maintainability and scalability:

```
front/src/hooks/socket/
├── types.ts                    # Shared types and interfaces
├── useSocketConnection.ts      # Core connection management
├── useSocketPresence.ts        # Presence tracking features
├── useSocketNotifications.ts   # Real-time notifications
├── useSocketEvents.ts          # Basic/testing events
├── index.ts                    # Clean exports
└── ../useSocket.ts            # Main orchestrator hook
```

### Main useSocket Hook

The main hook orchestrates all feature hooks while maintaining backward compatibility:

```typescript
// front/src/hooks/useSocket.ts
'use client';

import { SocketHookReturn } from './socket/types';
import { useSocketConnection } from './socket/useSocketConnection';
import { useSocketEvents } from './socket/useSocketEvents';
import { useSocketNotifications } from './socket/useSocketNotifications';
import { useSocketPresence } from './socket/useSocketPresence';

export function useSocket(): SocketHookReturn {
  // Core connection management
  const connectionHook = useSocketConnection();

  // Presence tracking
  const presenceHook = useSocketPresence(connectionHook);

  // Real-time notifications
  const notificationsHook = useSocketNotifications(connectionHook);

  // Basic/testing events
  const eventsHook = useSocketEvents(connectionHook);

  return {
    // Base socket context
    socket: connectionHook.socket,
    status: connectionHook.status,
    emit: connectionHook.emit,
    on: connectionHook.on,
    off: connectionHook.off,

    // Connection management
    connect: connectionHook.connect,
    disconnect: connectionHook.disconnect,

    // Presence state and actions
    presence: {
      myPresence: presenceHook.myPresence,
      friendsPresence: presenceHook.friendsPresence,
      onlineUsers: presenceHook.onlineUsers,
    },
    updateActivityStatus: presenceHook.updateActivityStatus,
    getMyPresence: presenceHook.getMyPresence,
    getFriendsPresence: presenceHook.getFriendsPresence,
    getOnlineUsers: presenceHook.getOnlineUsers,
    updateOnlineStatusVisibility: presenceHook.updateOnlineStatusVisibility,

    // Notification state and actions
    notifications: {
      unreadCount: notificationsHook.unreadCount,
      latestNotification: notificationsHook.latestNotification,
      lastUpdate: notificationsHook.lastUpdate,
    },
    requestUnreadCount: notificationsHook.requestUnreadCount,
    markNotificationRead: notificationsHook.markNotificationRead,
  };
}
```

### useSocket Hook Usage

```typescript
import { useSocket, UserActivityStatus } from '@/hooks/useSocket';

function MyComponent() {
  const {
    socket,
    status,
    presence,
    notifications,
    emit,
    updateActivityStatus,
    getMyPresence,
    getFriendsPresence,
    requestUnreadCount
  } = useSocket();

  // Send custom event
  const handleSendMessage = () => {
    emit('my_custom_event', { message: 'Hello' });
  };

  // Update activity status
  const handleActivityChange = () => {
    updateActivityStatus(UserActivityStatus.TYPING);
  };

  // Request unread notifications count
  const handleGetUnreadCount = () => {
    requestUnreadCount();
  };

  // Listen to custom events
  useEffect(() => {
    if (!socket) return;

    const handleCustomResponse = (data: any) => {
      console.log('Received custom response:', data);
    };

    socket.on('my_custom_response', handleCustomResponse);

    // Cleanup
    return () => {
      socket.off('my_custom_response', handleCustomResponse);
    };
  }, [socket]);

  return (
    <div>
      <p>Status: {status.connected ? 'Connected' : 'Disconnected'}</p>
      <p>Online Friends: {presence.friendsPresence.length}</p>
      <p>Unread Notifications: {notifications.unreadCount}</p>
      <button onClick={handleSendMessage}>Send Message</button>
      <button onClick={handleActivityChange}>Set Typing</button>
      <button onClick={handleGetUnreadCount}>Get Unread Count</button>
    </div>
  );
}
```

### Individual Feature Hooks

You can also use individual feature hooks independently if needed:

```typescript
// For connection-only features
import { useSocketConnection } from '@/hooks/socket/useSocketConnection';

function ConnectionComponent() {
  const { socket, status, connect, disconnect } = useSocketConnection();
  // Use only connection features
}

// For presence-only features
import { useSocketPresence } from '@/hooks/socket/useSocketPresence';

function PresenceComponent() {
  const connectionHook = useSocketConnection();
  const { myPresence, friendsPresence, updateActivityStatus } = useSocketPresence(connectionHook);
  // Use only presence features
}

// For notifications-only features
import { useSocketNotifications } from '@/hooks/socket/useSocketNotifications';

function NotificationComponent() {
  const connectionHook = useSocketConnection();
  const { unreadCount, latestNotification, requestUnreadCount } = useSocketNotifications(connectionHook);
  // Use only notification features
}
```

### SocketProvider Integration

The SocketProvider offers automatic socket connection management with advanced features:

```typescript
// front/src/providers/SocketProvider.tsx
'use client';

import { SocketHookReturn, useSocket } from '@/hooks/useSocket';
import { useAuthStore } from '@/store/authStore';
import { ReactNode, createContext, useContext } from 'react';

const SocketContext = createContext<SocketHookReturn | null>(null);

interface SocketProviderProps {
  children: ReactNode;
  /**
   * Whether to show connection status notifications
   * @default true
   */
  showNotifications?: boolean;
  /**
   * Whether to auto-connect when authenticated
   * @default true
   */
  autoConnect?: boolean;
  /**
   * Custom connection success message
   */
  onConnectionSuccess?: (socketId: string) => void;
  /**
   * Custom connection error handler
   */
  onConnectionError?: (error: string) => void;
}

export function SocketProvider({
  children,
  showNotifications = true,
  autoConnect = true,
  onConnectionSuccess,
  onConnectionError,
}: SocketProviderProps) {
  const socket = useSocket();
  const { isAuthenticated } = useAuthStore();

  // Advanced connection management and notifications
  // (See full implementation in the actual file)

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocketContext(): SocketHookReturn {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocketContext must be used within SocketProvider');
  }
  return context;
}
```

#### Usage in Layout:

```typescript
// app/layout.tsx
import { SocketProvider } from '@/providers/SocketProvider';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SocketProvider
      showNotifications={true}
      autoConnect={true}
      onConnectionSuccess={(socketId) => console.log('Connected:', socketId)}
      onConnectionError={(error) => console.error('Connection failed:', error)}
    >
      {children}
    </SocketProvider>
  );
}
```

## Adding New Functionality

### 1. Friend Request Notifications

#### Backend Implementation
```typescript
// In socket.gateway.ts
@SubscribeMessage('friend_request_sent')
async handleFriendRequestSent(
  @ConnectedSocket() client: Socket,
  @MessageBody() data: { toUserId: string, message?: string },
) {
  const userInfo = this.authenticatedUsers.get(client.id);
  if (!userInfo) return;

  // Send notification to target user
  this.sendToUser(data.toUserId, SocketEvents.FRIEND_REQUEST_RECEIVED, {
    requestId: generateId(),
    fromUser: {
      id: userInfo.userId,
      email: userInfo.user.email,
    },
    message: data.message,
    timestamp: new Date(),
  });
}
```

#### Frontend Usage
```typescript
const { emit, on } = useSocket();

// Send friend request
const sendFriendRequest = (toUserId: string, message: string) => {
  emit('friend_request_sent', { toUserId, message });
};

// Listen for incoming requests
useEffect(() => {
  const handleFriendRequest = (data: FriendRequestEventPayload) => {
    // Show notification, update UI, etc.
    showNotification(`Friend request from ${data.fromUser.email}`);
  };

  on('friend_request_received', handleFriendRequest);

  return () => off('friend_request_received', handleFriendRequest);
}, [on, off]);
```

### 2. Typing Indicators

#### Backend Implementation
```typescript
@SubscribeMessage('typing_start')
async handleTypingStart(
  @ConnectedSocket() client: Socket,
  @MessageBody() data: { chatId: string },
) {
  const userInfo = this.authenticatedUsers.get(client.id);
  if (!userInfo) return;

  // Update presence to typing
  await this.presenceService.updateUserActivity(
    userInfo.userId,
    UserActivityStatus.TYPING
  );

  // Notify chat participants
  client.to(`chat:${data.chatId}`).emit('user_typing', {
    userId: userInfo.userId,
    email: userInfo.user.email,
    chatId: data.chatId,
  });
}
```

### 3. Real-Time Notifications

#### Backend Implementation
```typescript
// Notification service integration
async sendNotification(userId: string, notification: Notification) {
  // Store in database
  await this.notificationService.create(notification);

  // Send real-time update
  this.sendToUser(userId, 'notification_received', {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    timestamp: new Date(),
  });
}
```

## Best Practices

### Backend

1. **Always authenticate** socket connections before processing events
2. **Use presence service** for user state management
3. **Implement proper error handling** with meaningful error codes
4. **Log important events** for debugging and monitoring
5. **Use Redis** for scalable state management
6. **Validate input data** in all message handlers
7. **Rate limit** socket events to prevent abuse

```typescript
// Good example
@SubscribeMessage('my_event')
async handleMyEvent(
  @ConnectedSocket() client: Socket,
  @MessageBody() data: MyEventDto, // Use DTO for validation
) {
  const userInfo = this.authenticatedUsers.get(client.id);

  if (!userInfo) {
    client.emit('error', { code: 'AUTH_REQUIRED' });
    return;
  }

  try {
    // Validate data
    if (!data.message || data.message.length > 1000) {
      client.emit('error', { code: 'INVALID_DATA' });
      return;
    }

    // Process event
    const result = await this.processEvent(data, userInfo.userId);

    client.emit('my_event_response', { success: true, result });
    this.logger.debug(`Processed event for ${userInfo.user.email}`);

  } catch (error) {
    this.logger.error('Event processing failed:', error);
    client.emit('error', { code: 'PROCESSING_ERROR' });
  }
}
```

### Frontend

1. **Always check connection status** before emitting events
2. **Use the SocketProvider** for automatic connection management
3. **Clean up event listeners** in useEffect cleanup
4. **Handle reconnection gracefully** in UI
5. **Show connection status** to users
6. **Implement optimistic updates** for better UX

```typescript
// Good example
function MyComponent() {
  const { socket, status, emit } = useSocket();

  const sendMessage = useCallback((message: string) => {
    if (!status.connected) {
      toast.error('Not connected to server');
      return;
    }

    emit('send_message', { message });

    // Optimistic update
    setMessages(prev => [...prev, {
      id: 'temp',
      message,
      sending: true
    }]);
  }, [status.connected, emit]);

  // Handle responses
  useEffect(() => {
    if (!socket) return;

    const handleMessageSent = (data: any) => {
      // Replace optimistic message with real one
      setMessages(prev => prev.map(msg =>
        msg.id === 'temp' ? { ...data, sending: false } : msg
      ));
    };

    const handleError = (error: any) => {
      toast.error(error.message);
      // Remove failed message
      setMessages(prev => prev.filter(msg => msg.id !== 'temp'));
    };

    socket.on('message_sent', handleMessageSent);
    socket.on('error', handleError);

    return () => {
      socket.off('message_sent', handleMessageSent);
      socket.off('error', handleError);
    };
  }, [socket]);

  return (
    <div>
      <ConnectionStatus status={status} />
      {/* Your component UI */}
    </div>
  );
}
```

## Troubleshooting

### Common Issues

#### 1. Socket Won't Connect
- Check JWT token validity
- Verify CORS configuration
- Check Redis connection
- Ensure socket service is running

#### 2. Events Not Received
- Check event spelling
- Verify authentication
- Check if user is in correct room
- Look at server logs

#### 3. Memory Leaks
- Always clean up socket listeners
- Use useCallback for event handlers
- Check for circular references

#### 4. Performance Issues
- Use Redis for scaling
- Implement rate limiting
- Optimize presence queries
- Monitor connection counts

#### 5. Multiple Connections Issue
**Problem**: User has multiple browser tabs open, creating multiple socket connections.

**Solution**: Our system correctly handles this by:
- Tracking all connections per user in Redis (`user:sockets:userId`)
- Only setting user offline when ALL connections close
- Displaying clear information about connection vs. user counts

**Debug Tools**:
```typescript
// Check user's connection count
const connectionCount = await this.presenceService.getUserConnectionCount(userId);

// Check all online users
const onlineUsers = await this.presenceService.getOnlineUsers();

// Get server status with connection details
emit('get_server_status'); // Returns totalSocketConnections vs uniqueOnlineUsers
```

### Debugging

#### Backend Logging
```bash
# Socket service logs
pnpm run start:socket

# Redis monitoring
redis-cli monitor

# Check online users
redis-cli smembers users:online

# Check user's socket connections
redis-cli smembers user:sockets:USER_ID_HERE

# Check socket-to-user mapping
redis-cli get socket:user:SOCKET_ID_HERE
```

#### Frontend Debugging
```javascript
// In browser console
window.socket = useSocket(); // Expose socket globally
socket.status; // Check connection status
socket.presence; // Check presence state
socket.notifications; // Check notification state

// Check server status
socket.emit('get_server_status');

// Debug individual feature hooks (if needed)
import { useSocketConnection } from '@/hooks/socket/useSocketConnection';
window.connectionHook = useSocketConnection();
```

#### Redis Debugging Commands
```bash
# Monitor all Redis commands
redis-cli monitor

# Check all keys
redis-cli keys "*"

# Check online users
redis-cli smembers users:online

# Check specific user's connections
redis-cli smembers user:sockets:790316da-9463-418f-9ad1-9ef651e14b8c

# Check presence data
redis-cli get user:presence:790316da-9463-418f-9ad1-9ef651e14b8c

# Check socket mapping
redis-cli get socket:user:abc123socketid

# Get Redis info
redis-cli info
```

## API Reference

### Backend Events

#### Authentication Events
- `auth_success` - Authentication successful
- `auth_error` - Authentication failed
- `connection_established` - Welcome message after auth

#### Presence Events
- `update_activity_status` - Change activity status
- `get_my_presence` - Get own presence info
- `get_friends_presence` - Get friends' presence
- `get_online_users` - Get all online users
- `update_online_status_visibility` - Control privacy

#### Notification Events
- `user_online` - Friend came online
- `user_offline` - Friend went offline

### Frontend Hook API

```typescript
// Main Socket Hook Return Type
interface SocketHookReturn extends BaseSocketContext {
  presence: PresenceState;
  notifications: NotificationState;
  connect: () => void;
  disconnect: () => void;
  // Presence methods
  updateActivityStatus: (activityStatus: UserActivityStatus) => void;
  getMyPresence: () => void;
  getFriendsPresence: () => void;
  getOnlineUsers: () => void;
  updateOnlineStatusVisibility: (showOnlineStatus: boolean) => void;
  // Notification methods
  requestUnreadCount: () => void;
  markNotificationRead: (notificationId: string) => void;
}

// Base Socket Context
interface BaseSocketContext {
  socket: Socket | null;
  status: SocketStatus;
  emit: (event: string, data?: unknown) => void;
  on: (event: string, callback: (...args: unknown[]) => void) => void;
  off: (event: string, callback?: (...args: unknown[]) => void) => void;
}

// Socket Status
interface SocketStatus {
  connected: boolean;
  connecting: boolean;
  error: string | null;
  reconnectAttempts: number;
}

// Presence State
interface PresenceState {
  myPresence: UserPresenceData | null;
  friendsPresence: UserPresenceData[];
  onlineUsers: UserPresenceData[];
}

// Notification State
interface NotificationState {
  unreadCount: number;
  latestNotification: NotificationData | null;
  lastUpdate: Date | null;
}

// User Activity Status
enum UserActivityStatus {
  ACTIVE = 'active',
  IDLE = 'idle',
  TYPING = 'typing',
  AWAY = 'away',
}
```

### Environment Variables

```bash
# Socket Service
SOCKET_SERVICE_PORT=3007
SOCKET_URL=ws://localhost:3007
FRONTEND_URL=http://localhost:3000

# JWT Configuration
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-key
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_EXPIRES_IN=7d

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Microservice Connections
AUTH_SERVICE_HOST=localhost
AUTH_SERVICE_PORT=4002
USER_SERVICE_HOST=localhost
USER_SERVICE_PORT=4004
```

## Conclusion

The socket system provides a robust foundation for real-time features with a modern, maintainable architecture. It's designed to be:

- **Scalable**: Redis-backed for multi-server deployment
- **Secure**: JWT authentication and proper error handling
- **Type-safe**: Full TypeScript support across all layers
- **Maintainable**: Feature-based architecture with separation of concerns
- **Extensible**: Easy to add new events and functionality
- **Production-ready**: Comprehensive error handling and monitoring
- **Multi-connection aware**: Properly handles multiple browser tabs/devices per user
- **Developer-friendly**: Individual hooks can be used independently

### Key Achievements

1. **Feature-Based Architecture**: Frontend hooks organized by functionality for better maintainability
2. **Advanced Presence System**: Handles multiple connections per user intelligently
3. **Real-time Notifications**: Integrated notification system with React Query cache invalidation
4. **Redis Integration**: Provides persistence, scaling, and efficient operations
5. **Type Safety**: Full TypeScript coverage across frontend and backend
6. **Modular Design**: Each feature can be tested, modified, or extended independently
7. **Backward Compatibility**: Main hook maintains the same API while using new architecture
8. **Production Ready**: Comprehensive error handling, logging, and monitoring

### Architecture Benefits

The new feature-based architecture provides:

- **Separation of Concerns**: Each hook handles a single responsibility
- **Testability**: Individual features can be unit tested independently
- **Reusability**: Feature hooks can be used in isolation when needed
- **Scalability**: New features can be added as separate hooks without affecting existing code
- **Maintainability**: Changes to one feature don't impact others
- **Code Organization**: Clear structure that's easy to navigate and understand

For questions or contributions, refer to the main project documentation or open an issue in the repository.
