import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CreateRatingDto,
  RatingResponseDto,
  UserRatingsResponseDto,
} from '@app/common';
import { PrismaService } from '../database/prisma.service';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class RatingService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('USER_SERVICE') private readonly userService: ClientProxy,
  ) {}

  async createRating(
    raterUserId: string,
    createRatingDto: CreateRatingDto,
  ): Promise<RatingResponseDto> {
    const { ratedUserId, score, comment } = createRatingDto;

    // Prevent self-rating
    if (raterUserId === ratedUserId) {
      throw new BadRequestException('You cannot rate yourself');
    }

    // Check if rating already exists
    const existingRating = await this.prisma.rating.findUnique({
      where: {
        ratedUserId_raterUserId: {
          ratedUserId,
          raterUserId,
        },
      },
    });

    if (existingRating) {
      throw new BadRequestException('You have already rated this user');
    }

    // Create rating
    const rating = await this.prisma.rating.create({
      data: {
        ratedUserId,
        raterUserId,
        score,
        comment,
      },
    });

    return {
      ...rating,
      comment: rating.comment ?? undefined,
    };
  }

  async getUserRatings(userId: string): Promise<UserRatingsResponseDto> {
    const ratings = await this.prisma.rating.findMany({
      where: { ratedUserId: userId },
      orderBy: { createdAt: 'desc' },
    });

    const total = ratings.length;
    const averageScore =
      total > 0
        ? ratings.reduce((sum, r) => sum + r.score, 0) / total
        : undefined;

    // Enrich ratings with user information from user-service
    const enrichedRatings = await Promise.all(
      ratings.map(async (rating) => {
        try {
          // Get rater user info from user-service using USER_FIND_BY_ID pattern
          const userResponse = await firstValueFrom(
            this.userService.send(
              { cmd: 'user_find_by_id' },
              rating.raterUserId,
            ),
          );

          return {
            ...rating,
            comment: rating.comment ?? undefined,
            raterNickname: userResponse?.data?.nickname ?? 'Anonymous',
            raterProfilePictureUrl:
              userResponse?.data?.profile?.profilePictureUrl,
          };
        } catch (error) {
          // If user service fails, return rating with default values
          console.error(
            `Failed to fetch user info for ${rating.raterUserId}:`,
            error,
          );
          return {
            ...rating,
            comment: rating.comment ?? undefined,
            raterNickname: 'Anonymous',
            raterProfilePictureUrl: undefined,
          };
        }
      }),
    );

    return {
      ratings: enrichedRatings,
      total,
      averageScore,
    };
  }

  async deleteRating(ratingId: string, raterUserId: string): Promise<void> {
    const rating = await this.prisma.rating.findUnique({
      where: { id: ratingId },
    });

    if (!rating) {
      throw new NotFoundException('Rating not found');
    }

    if (rating.raterUserId !== raterUserId) {
      throw new BadRequestException('You can only delete your own ratings');
    }

    await this.prisma.rating.delete({
      where: { id: ratingId },
    });
  }

  async hasUserRated(
    raterUserId: string,
    ratedUserId: string,
  ): Promise<boolean> {
    const rating = await this.prisma.rating.findUnique({
      where: {
        ratedUserId_raterUserId: {
          ratedUserId,
          raterUserId,
        },
      },
    });

    return !!rating;
  }
}
