import { IJwtPayload } from '@app/common';
import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

/**
 * Socket JWT Authentication Guard
 *
 * This guard handles JWT authentication for WebSocket connections:
 * - Extracts JWT token from socket handshake auth or query
 * - Validates token using JwtService
 * - Attaches user info to socket for future use
 * - Throws WsException for authentication failures
 */
@Injectable()
export class SocketJwtGuard {
  private readonly logger = new Logger(SocketJwtGuard.name);

  constructor(private readonly jwtService: JwtService) {}

  /**
   * Validates JWT token from socket connection
   * @param client - Socket.IO client
   * @returns Promise<IJwtPayload | null> - User payload if valid, null if invalid
   */
  async validateToken(client: Socket): Promise<IJwtPayload | null> {
    try {
      // Extract token from auth or query parameters
      const token = this.extractTokenFromSocket(client);

      if (!token) {
        this.logger.warn(`❌ No token provided for socket ${client.id}`);
        return null;
      }

      // Verify JWT token
      const payload = await this.jwtService.verifyAsync<IJwtPayload>(token);

      if (!payload.email) {
        this.logger.warn(`❌ Invalid token payload for socket ${client.id}`);
        return null;
      }

      this.logger.log(
        `✅ Token validated for user ${payload.email} (socket: ${client.id})`,
      );

      // Safely attach user info to socket
      this.attachUserToSocket(client, payload);

      return payload;
    } catch (error) {
      this.logger.error(
        `🚫 JWT validation failed for socket ${client.id}:`,
        error,
      );
      return null;
    }
  }

  /**
   * Safely attaches user information to socket data
   */
  private attachUserToSocket(client: Socket, payload: IJwtPayload): void {
    client.data = {
      user: payload,
      userId: payload.sub,
      email: payload.email,
      roles: payload.roles,
      authenticatedAt: new Date(),
    };
  }

  /**
   * Extracts JWT token from socket handshake
   * Supports multiple token sources:
   * 1. auth.token (preferred)
   * 2. query.token (fallback)
   * 3. headers.authorization (Bearer token)
   */
  private extractTokenFromSocket(client: Socket): string | null {
    const { auth, query, headers } = client.handshake;

    // Method 1: auth.token (preferred for Socket.IO)
    if (auth.token && typeof auth.token === 'string') {
      return auth.token;
    }

    // Method 2: query.token (fallback)
    if (query.token && typeof query.token === 'string') {
      return query.token;
    }

    // Method 3: Authorization header (Bearer token)
    const authHeader = headers.authorization;
    if (authHeader && typeof authHeader === 'string') {
      const matches = authHeader.match(/^Bearer\s+(.+)$/);
      if (matches?.[1]) {
        return matches[1];
      }
    }

    return null;
  }

  /**
   * Validates socket connection and throws exception if invalid
   * @param client - Socket.IO client
   * @throws WsException if authentication fails
   */
  async validateConnection(client: Socket): Promise<IJwtPayload> {
    const payload = await this.validateToken(client);

    if (!payload) {
      this.logger.warn(`🚫 Authentication failed for socket ${client.id}`);
      throw new WsException(
        'Authentication failed: Invalid or missing JWT token',
      );
    }

    return payload;
  }

  /**
   * Check if socket is authenticated
   * @param client - Socket.IO client
   * @returns boolean - True if socket has valid user data
   */
  isAuthenticated(client: Socket): boolean {
    const socketData = client.data as Record<string, unknown> | undefined;
    return !!(socketData?.user && socketData.userId);
  }

  /**
   * Get authenticated user from socket
   * @param client - Socket.IO client
   * @returns IJwtPayload | null - User data if authenticated
   */
  getUser(client: Socket): IJwtPayload | null {
    const socketData = client.data as Record<string, unknown> | undefined;
    const user = socketData?.user;
    return user && typeof user === 'object' ? (user as IJwtPayload) : null;
  }

  /**
   * Get user ID from socket
   * @param client - Socket.IO client
   * @returns string | null - User ID if authenticated
   */
  getUserId(client: Socket): string | null {
    const socketData = client.data as Record<string, unknown> | undefined;
    const userId = socketData?.userId;
    return userId && typeof userId === 'string' ? userId : null;
  }
}
