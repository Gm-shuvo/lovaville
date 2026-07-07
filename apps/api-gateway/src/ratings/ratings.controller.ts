import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Request } from 'express';
import {
  BaseResponseDto,
  CreateRatingDto,
  IJwtPayload,
  MicroserviceClient,
  RatingResponseDto,
  UserRatingsResponseDto,
} from '@app/common';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';

@Controller('ratings')
@UseGuards(JwtGuard)
export class RatingsController {
  private readonly client = new MicroserviceClient();

  constructor(
    @Inject('SOCIAL_SERVICE') private readonly socialService: ClientProxy,
  ) {}

  @Post()
  async createRating(
    @Req() req: Request,
    @Body() createRatingDto: CreateRatingDto,
  ): Promise<BaseResponseDto<RatingResponseDto>> {
    const jwtPayload = req.user as IJwtPayload;
    const raterUserId = jwtPayload.sub;

    return this.client.sendAndWrap<RatingResponseDto>(
      this.socialService,
      { cmd: 'create_rating' },
      { raterUserId, createRatingDto },
      { operation: 'create rating' },
    );
  }

  @Get('user/:userId')
  async getUserRatings(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<UserRatingsResponseDto>> {
    return this.client.sendAndWrap<UserRatingsResponseDto>(
      this.socialService,
      { cmd: 'get_user_ratings' },
      { userId },
      { operation: 'get user ratings' },
    );
  }

  @Delete(':ratingId')
  async deleteRating(
    @Req() req: Request,
    @Param('ratingId') ratingId: string,
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    const jwtPayload = req.user as IJwtPayload;
    const raterUserId = jwtPayload.sub;

    return this.client.sendAndWrap<{ success: boolean }>(
      this.socialService,
      { cmd: 'delete_rating' },
      { ratingId, raterUserId },
      { operation: 'delete rating' },
    );
  }

  @Get('check/:ratedUserId')
  async hasUserRated(
    @Req() req: Request,
    @Param('ratedUserId') ratedUserId: string,
  ): Promise<BaseResponseDto<{ hasRated: boolean }>> {
    const jwtPayload = req.user as IJwtPayload;
    const raterUserId = jwtPayload.sub;

    return this.client.sendAndWrap<{ hasRated: boolean }>(
      this.socialService,
      { cmd: 'has_user_rated' },
      { raterUserId, ratedUserId },
      { operation: 'check if user has rated' },
    );
  }
}
