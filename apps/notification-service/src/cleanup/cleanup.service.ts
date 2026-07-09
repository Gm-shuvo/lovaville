import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class CleanupService {
  private readonly logger = new Logger(CleanupService.name);

  constructor(private readonly prisma: PrismaService) {}

  async cleanupUserData(
    userId: string,
  ): Promise<{
    success: boolean;
    message: string;
    itemsDeleted: Record<string, number>;
  }> {
    this.logger.log(`Starting cleanup of notification data for user ${userId}`);

    const itemsDeleted: Record<string, number> = {};

    try {
      const [notificationsDeleted, preferencesDeleted] =
        await this.prisma.$transaction([
          this.prisma.notification.deleteMany({ where: { userId } }),
          this.prisma.notificationPreference.deleteMany({ where: { userId } }),
        ]);

      itemsDeleted.notifications = notificationsDeleted.count;
      itemsDeleted.preferences = preferencesDeleted.count;

      const totalDeleted = Object.values(itemsDeleted).reduce(
        (sum, count) => sum + count,
        0,
      );

      this.logger.log(
        `Successfully cleaned up ${totalDeleted} items for user ${userId}`,
        itemsDeleted,
      );

      return {
        success: true,
        message: `Cleaned up ${totalDeleted} notification items`,
        itemsDeleted,
      };
    } catch (error) {
      this.logger.error(
        `Failed to cleanup notification data for user ${userId}:`,
        error,
      );
      throw error;
    }
  }
}
