import { IJwtPayload } from '@app/common';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';

/**
 * Interface for socket gateway methods needed by handlers
 */
export interface ISocketGateway {
  server: Server;
  authenticatedUsers: Map<
    string,
    {
      userId: string;
      socketId: string;
      user: IJwtPayload;
      connectedAt: Date;
    }
  >;
}

/**
 * Base interface for socket event handlers
 *
 * Each handler is responsible for a specific domain of socket functionality
 * and should implement this interface to ensure consistent behavior.
 */
export interface ISocketHandler {
  /**
   * Initialize the handler with the gateway instance
   */
  initialize?(gateway: ISocketGateway): void;

  /**
   * Handle user connection event (optional)
   */
  handleConnection?(client: Socket, user: IJwtPayload): Promise<void>;

  /**
   * Handle user disconnection event (optional)
   */
  handleDisconnection?(client: Socket, userId?: string): Promise<void>;

  /**
   * Register socket event listeners (optional)
   */
  registerEventHandlers?(gateway: ISocketGateway): void;
}

/**
 * Base abstract class for socket handlers
 *
 * Provides common functionality and utilities for all handlers
 */
export abstract class BaseSocketHandler implements ISocketHandler {
  protected readonly logger: Logger;

  constructor(loggerContext: string) {
    this.logger = new Logger(loggerContext);
  }

  /**
   * Initialize the handler (optional implementation)
   */
  initialize?(gateway: ISocketGateway): void;

  /**
   * Handle connection (optional implementation)
   */
  handleConnection?(client: Socket, user: IJwtPayload): Promise<void>;

  /**
   * Handle disconnection (optional implementation)
   */
  handleDisconnection?(client: Socket, userId?: string): Promise<void>;

  /**
   * Register event handlers (optional implementation)
   */
  registerEventHandlers?(gateway: ISocketGateway): void;

  /**
   * Utility method to get authenticated user info from gateway
   */
  protected getAuthenticatedUser(
    gateway: ISocketGateway,
    clientId: string,
  ):
    | {
        userId: string;
        socketId: string;
        user: IJwtPayload;
        connectedAt: Date;
      }
    | undefined {
    return gateway.authenticatedUsers.get(clientId);
  }

  /**
   * Utility method to emit to a specific user
   */
  protected sendToUser(
    gateway: ISocketGateway,
    userId: string,
    event: string,
    data: unknown,
  ): boolean {
    try {
      gateway.server.to(`user:${userId}`).emit(event, data);
      this.logger.debug(`📤 Sent '${event}' to user ${userId}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send message to user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Utility method to broadcast to all users
   */
  protected broadcastToAll(
    gateway: ISocketGateway,
    event: string,
    data: unknown,
  ): void {
    try {
      gateway.server.emit(event, data);
      this.logger.debug(`📢 Broadcasted '${event}' to all users`);
    } catch (error) {
      this.logger.error(`Failed to broadcast message:`, error);
    }
  }
}
