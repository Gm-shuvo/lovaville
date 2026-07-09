import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import type { UserSession } from '../generated/prisma';
import { CreateSessionDto } from './dto/create-session.dto';

import { SessionResponseDto, SessionStatsDto } from '@app/common';
import { UpdateSessionActivityDto } from './dto/update-session-activity.dto';

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);
  private readonly MAX_SESSIONS_ALLOWED = 5;
  constructor(private readonly prisma: PrismaService) {}

  async createSession(
    createSessionDto: CreateSessionDto,
  ): Promise<UserSession> {
    this.logger.log(`Creating session for user ${createSessionDto.userId}`);

    const activeSessions = await this.prisma.userSession.findMany({
      where: {
        userId: createSessionDto.userId,
        isActive: true,
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        lastActivity: 'asc',
      },
    });

    if (activeSessions.length >= this.MAX_SESSIONS_ALLOWED) {
      const oldestSession = activeSessions[0];
      await this.terminateSession(oldestSession.id);
      this.logger.log('🗑️ Removed oldest session');
    }

    const location = this.getLocationFromIP(createSessionDto.ipAddress);

    const session = await this.prisma.userSession.create({
      data: {
        userId: createSessionDto.userId,
        sessionToken: createSessionDto.sessionToken,
        deviceId: createSessionDto.deviceId,
        ipAddress: createSessionDto.ipAddress,
        userAgent: createSessionDto.userAgent,
        location,
        expiresAt: createSessionDto.expiresAt,
      },
    });

    this.logger.log(`Session created for user ${createSessionDto.userId}`);

    return session;
  }

  async findActiveSession(sessionToken: string): Promise<UserSession | null> {
    return await this.prisma.userSession.findFirst({
      where: { sessionToken, isActive: true, expiresAt: { gt: new Date() } },
    });
  }

  async updateSessionActivity(
    data: UpdateSessionActivityDto,
  ): Promise<UserSession | null> {
    const session = await this.prisma.userSession.findFirst({
      where: { sessionToken: data.sessionToken, isActive: true },
    });

    if (!session) {
      return null;
    }

    return await this.prisma.userSession.update({
      where: { id: session.id },
      data: {
        lastActivity: new Date(),
        location: data.location ?? session.location,
      },
    });
  }

  async getUserActiveSessions(userId: string): Promise<SessionResponseDto[]> {
    const sessions = await this.prisma.userSession.findMany({
      where: { userId, isActive: true, expiresAt: { gt: new Date() } },
      orderBy: { lastActivity: 'desc' },
      select: {
        id: true,
        deviceId: true,
        ipAddress: true,
        userAgent: true,
        location: true,
        lastActivity: true,
        createdAt: true,
      },
    });

    return sessions.map((session) => ({
      ...session,
      location: session.location ?? undefined,
    }));
  }

  async terminateSession(sessionId: string): Promise<UserSession> {
    this.logger.log(`Terminating session ${sessionId}`);
    return await this.prisma.userSession.update({
      where: { id: sessionId },
      data: { isActive: false },
    });
  }

  async terminateSessionByToken(sessionToken: string) {
    this.logger.log(`Terminating session by token ${sessionToken}`);
    const session = await this.prisma.userSession.findFirst({
      where: { sessionToken, isActive: true },
    });

    if (!session) {
      this.logger.log(`Session not found for token ${sessionToken}`);
      return null;
    }

    return this.terminateSession(session.id);
  }

  async terminateAllUserSessions(
    userId: string,
    excludeSessionId?: string,
  ): Promise<boolean> {
    this.logger.log(`Terminating all sessions for user ${userId}`);
    const result = await this.prisma.userSession.updateMany({
      where: { userId, isActive: true, id: { not: excludeSessionId } },
      data: { isActive: false },
    });

    return result.count > 0;
  }

  async getSessionStats(userId: string): Promise<SessionStatsDto> {
    const [activeCount, totalCount] = await Promise.all([
      this.prisma.userSession.count({
        where: {
          userId,
          isActive: true,
          expiresAt: { gt: new Date() },
        },
      }),
      this.prisma.userSession.count({
        where: { userId },
      }),
    ]);

    return {
      activeSessionsCount: activeCount,
      totalSessionsCount: totalCount,
      maxSessionsAllowed: this.MAX_SESSIONS_ALLOWED,
    };
  }

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupExpiredSessions() {
    this.logger.log('Cleaning up expired sessions');
    const result = await this.prisma.userSession.updateMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          {
            isActive: false,
            lastActivity: { lt: new Date(Date.now() - 1000 * 60 * 60 * 24) },
          },
        ],
      },
      data: { isActive: false },
    });

    this.logger.log(`Cleaned up ${result.count} expired sessions`);
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupOldSessions() {
    this.logger.log('Cleaning up old sessions');
    const result = await this.prisma.userSession.deleteMany({
      where: {
        isActive: false,
        createdAt: { lt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30) },
      },
    });

    this.logger.log(`Cleaned up ${result.count} old sessions`);
  }

  private getLocationFromIP(ipAddress: string): string {
    if (ipAddress === '127.0.0.1' || ipAddress === 'localhost') {
      return 'Local Development';
    }

    // For now, return immediately without geolocation to avoid login delays
    // TODO: In production, integrate with fast IP geolocation service
    return 'Unknown Location';

    // TODO:In production, integrate with IP geolocation service like:
    // - MaxMind GeoIP2
    // - IP2Location
    // - IPinfo.io
  }
}
