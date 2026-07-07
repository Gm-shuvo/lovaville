import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import { CreateBlacklistedTokenDto } from './dto/create-blacklisted-token.dto';

@Injectable()
export class BlacklistedTokensService {
  private readonly logger = new Logger(BlacklistedTokensService.name);

  constructor(private readonly prisma: PrismaService) {}

  async blacklistToken(data: CreateBlacklistedTokenDto) {
    this.logger.log(`🚫 Blacklisting token: ${data.jti} (${data.tokenType})`);

    // Check if token is already blacklisted to prevent duplicates
    const existingBlacklist = await this.prisma.blacklistedToken.findUnique({
      where: { jti: data.jti },
    });

    if (existingBlacklist) {
      this.logger.warn(`⚠️ Token already blacklisted: ${data.jti}`);
      return existingBlacklist;
    }

    try {
      const result = await this.prisma.blacklistedToken.create({
        data: {
          jti: data.jti,
          tokenType: data.tokenType,
          expiresAt: data.expiresAt,
          reason: data.reason ?? 'Manual revocation',
        },
      });

      this.logger.log(
        `✅ Successfully blacklisted token: ${result.jti} (${result.tokenType})`,
      );
      return result;
    } catch (error) {
      // Handle unique constraint violation (race condition protection)
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      if (error.code === 'P2002') {
        this.logger.warn(
          `⚠️ Token was already blacklisted by another process: ${data.jti}`,
        );
        // Return the existing record
        return await this.prisma.blacklistedToken.findUnique({
          where: { jti: data.jti },
        });
      }

      this.logger.error(`💥 Failed to blacklist token ${data.jti}:`, error);
      throw error;
    }
  }

  async isTokenBlacklisted(jti: string): Promise<boolean> {
    const blacklistedToken = await this.prisma.blacklistedToken.findUnique({
      where: { jti },
    });

    if (!blacklistedToken) {
      return false;
    }

    // Check if token is expired
    if (blacklistedToken.expiresAt < new Date()) {
      // Token expired, remove from blacklist asynchronously (don't wait for it)
      this.removeExpiredBlacklistedToken(jti).catch(error => {
        this.logger.error(
          `Failed to remove expired blacklisted token ${jti}:`,
          error,
        );
      });
      return false;
    }

    return true;
  }

  private async removeExpiredBlacklistedToken(jti: string): Promise<void> {
    try {
      await this.prisma.blacklistedToken.delete({
        where: { jti },
      });
      this.logger.debug(`🗑️ Removed expired blacklisted token: ${jti}`);
    } catch (error: unknown) {
      // Ignore if token was already removed by another process
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-explicit-any
      if ((error as any).code !== 'P2025') {
        throw error;
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async blacklistAllUserTokens(userId: string, reason?: string) {
    this.logger.log(`🚫 Blacklisting all tokens for user: ${userId}`);

    // TODO: Implement this properly by finding all active tokens for the user
    // This would require tracking all issued tokens, which is complex
    // For now, we'll focus on refresh tokens and let access tokens expire naturally

    // Alternative approach: Add user to a "banned users" table and check during validation
    // This is more efficient than blacklisting individual tokens

    return {
      message: `All active tokens for user ${userId} have been marked for blacklisting because: ${reason}`,
      note: 'Individual token blacklisting not yet implemented - consider user-level banning for immediate effect',
    };
  }

  async removeFromBlacklist(jti: string) {
    this.logger.log(`✅ Removing token from blacklist: ${jti}`);

    try {
      return await this.prisma.blacklistedToken.delete({
        where: { jti },
      });
    } catch (error) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      if (error.code === 'P2025') {
        this.logger.warn(`⚠️ Token not found in blacklist: ${jti}`);
        return null;
      }
      throw error;
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async cleanupExpiredBlacklistedTokens() {
    this.logger.log('🧹 Starting expired blacklisted token cleanup...');

    try {
      const result = await this.prisma.blacklistedToken.deleteMany({
        where: {
          expiresAt: { lt: new Date() },
        },
      });

      this.logger.log(
        `✅ Cleaned up ${result.count} expired blacklisted tokens`,
      );
      return result;
    } catch (error) {
      this.logger.error(
        '💥 Failed to cleanup expired blacklisted tokens:',
        error,
      );
      throw error;
    }
  }

  // New method: Get blacklist statistics
  async getBlacklistStats() {
    const [totalBlacklisted, activeBlacklisted, expiredCount] =
      await Promise.all([
        this.prisma.blacklistedToken.count(),
        this.prisma.blacklistedToken.count({
          where: {
            expiresAt: { gt: new Date() },
          },
        }),
        this.prisma.blacklistedToken.count({
          where: {
            expiresAt: { lte: new Date() },
          },
        }),
      ]);

    return {
      totalBlacklisted,
      activeBlacklisted,
      expiredCount,
      cleanupNeeded: expiredCount > 0,
    };
  }

  // New method: Batch blacklist multiple tokens (useful for emergency scenarios)
  async blacklistMultipleTokens(tokens: CreateBlacklistedTokenDto[]) {
    this.logger.log(`🚫 Batch blacklisting ${tokens.length} tokens`);

    const results = [];
    let successCount = 0;
    let skipCount = 0;
    let errorCount = 0;

    for (const tokenData of tokens) {
      try {
        const result = await this.blacklistToken(tokenData);
        results.push(result);

        if (
          result?.createdAt &&
          new Date(result.createdAt) > new Date(Date.now() - 1000)
        ) {
          successCount++;
        } else {
          skipCount++; // Token was already blacklisted
        }
      } catch (error) {
        this.logger.error(`Failed to blacklist token ${tokenData.jti}:`, error);
        errorCount++;
      }
    }

    this.logger.log(
      `📊 Batch blacklist completed: ${successCount} new, ${skipCount} skipped, ${errorCount} errors`,
    );

    return {
      totalProcessed: tokens.length,
      successCount,
      skipCount,
      errorCount,
      results,
    };
  }
}
