import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  CreateRatingDto,
  RatingResponseDto,
  UserRatingsResponseDto,
} from '@app/common';
import { RatingService } from './rating.service';

@Controller()
export class RatingController {
  constructor(private readonly ratingService: RatingService) {}

  @MessagePattern({ cmd: 'create_rating' })
  async createRating(
    @Payload() data: { raterUserId: string; createRatingDto: CreateRatingDto },
  ): Promise<RatingResponseDto> {
    return this.ratingService.createRating(
      data.raterUserId,
      data.createRatingDto,
    );
  }

  @MessagePattern({ cmd: 'get_user_ratings' })
  async getUserRatings(
    @Payload() data: { userId: string },
  ): Promise<UserRatingsResponseDto> {
    return this.ratingService.getUserRatings(data.userId);
  }

  @MessagePattern({ cmd: 'delete_rating' })
  async deleteRating(
    @Payload() data: { ratingId: string; raterUserId: string },
  ): Promise<{ success: boolean }> {
    await this.ratingService.deleteRating(data.ratingId, data.raterUserId);
    return { success: true };
  }

  @MessagePattern({ cmd: 'has_user_rated' })
  async hasUserRated(
    @Payload() data: { raterUserId: string; ratedUserId: string },
  ): Promise<{ hasRated: boolean }> {
    const hasRated = await this.ratingService.hasUserRated(
      data.raterUserId,
      data.ratedUserId,
    );
    return { hasRated };
  }
}
