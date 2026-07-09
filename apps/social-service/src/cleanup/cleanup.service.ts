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
    this.logger.log(`Starting cleanup of social data for user ${userId}`);

    const itemsDeleted: Record<string, number> = {};

    try {
      const [
        postsDeleted,
        commentsDeleted,
        relationshipsDeleted,
        messagesDeleted,
        ratingsDeleted,
      ] = await this.prisma.$transaction([
        this.prisma.post.deleteMany({ where: { authorId: userId } }),
        this.prisma.comment.deleteMany({ where: { authorId: userId } }),
        this.prisma.userRelationship.deleteMany({
          where: {
            OR: [{ fromUserId: userId }, { toUserId: userId }],
          },
        }),
        this.prisma.message.deleteMany({
          where: { senderId: userId },
        }),
        this.prisma.rating.deleteMany({
          where: {
            OR: [{ raterUserId: userId }, { ratedUserId: userId }],
          },
        }),
      ]);

      itemsDeleted.posts = postsDeleted.count;
      itemsDeleted.comments = commentsDeleted.count;
      itemsDeleted.relationships = relationshipsDeleted.count;
      itemsDeleted.messages = messagesDeleted.count;
      itemsDeleted.ratings = ratingsDeleted.count;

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
        message: `Cleaned up ${totalDeleted} social items`,
        itemsDeleted,
      };
    } catch (error) {
      this.logger.error(
        `Failed to cleanup social data for user ${userId}:`,
        error,
      );
      throw error;
    }
  }
}
