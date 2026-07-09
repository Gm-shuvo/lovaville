import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateRatingDto {
  @IsString()
  @IsNotEmpty()
  ratedUserId!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  score!: number;

  @IsString()
  @IsOptional()
  comment?: string;
}

export class RatingResponseDto {
  id!: string;
  ratedUserId!: string;
  raterUserId!: string;
  score!: number;
  comment?: string;
  createdAt!: Date;

  // Additional fields for display
  raterNickname?: string;
  raterProfilePictureUrl?: string;
}

export class UserRatingsResponseDto {
  ratings!: RatingResponseDto[];
  total!: number;
  averageScore?: number;
}
