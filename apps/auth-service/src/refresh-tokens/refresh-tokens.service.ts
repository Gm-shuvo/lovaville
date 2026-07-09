import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import { CreateRefreshTokenDto } from './dto/create-refresh-token.dto';

@Injectable()
export class RefreshTokensService {
  private readonly logger = new Logger(RefreshTokensService.name);
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateRefreshTokenDto) {
    this.logger.log('Creating refresh token with data:', data);
    return await this.prisma.refreshToken.create({
      data: {
        token: data.token,
        userId: data.userId,
        deviceId: data.deviceId ?? 'unknown',
        ipAddress: data.ipAddress ?? 'unknown',
        userAgent: data.userAgent ?? 'unknown',
        expiresAt: data.expiresAt,
        isRevoked: data.isRevoked ?? false,
        updatedAt: new Date(),
      },
    });
  }

  async findValidToken(token: string) {
    this.logger.log('Finding valid token:', token);
    const result = await this.prisma.refreshToken.findFirst({
      where: {
        token,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
    });
    this.logger.log('Found token result:', result);
    return result;
  }

  async revokeToken(tokenId: string) {
    this.logger.log('Attempting to revoke token with ID:', tokenId);

    const existingToken = await this.prisma.refreshToken.findUnique({
      where: { id: tokenId },
    });
    this.logger.log('Existing token found:', existingToken);

    if (!existingToken) {
      throw new Error(`Token with ID ${tokenId} not found`);
    }

    return await this.prisma.refreshToken.update({
      where: { id: tokenId },
      data: { isRevoked: true, updatedAt: new Date() },
    });
  }

  async revokeAllUserTokens(userId: string) {
    this.logger.log('Revoking all tokens for user:', userId);
    return await this.prisma.refreshToken.updateMany({
      where: { userId, isRevoked: false },
      data: { isRevoked: true, updatedAt: new Date() },
    });
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async revokeAllExpiredTokens() {
    this.logger.log('Revoking all expired tokens');
    const result = await this.prisma.refreshToken.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          {
            isRevoked: true,
            updatedAt: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
          },
        ],
      },
    });
    this.logger.log('Revoked all expired tokens', result);
  }
}
