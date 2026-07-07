import { PROFILE_PATTERNS } from '@app/microservices';
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  CreateProfileDto,
  ProfileResponseDto,
  UpdateProfileDto,
} from './dto/profile.dto';
import { ProfileService } from './profile.service';

/**
 * Profile Controller for User Microservice
 *
 * This controller handles all profile-related message patterns.
 * Global exception filter and response interceptor ensure consistent
 * response format across all endpoints.
 *
 * All responses will be automatically wrapped in BaseResponseDto format:
 * {
 *   success: boolean,
 *   data: T,
 *   message?: string,
 *   error?: string
 * }
 */
@Controller()
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @MessagePattern(PROFILE_PATTERNS.PROFILE_CREATE)
  async createProfile(
    @Payload() payload: { createProfileDto: CreateProfileDto; userId: string },
  ): Promise<ProfileResponseDto> {
    return await this.profileService.createProfile(
      payload.createProfileDto,
      payload.userId,
    );
  }

  @MessagePattern(PROFILE_PATTERNS.PROFILE_FIND_BY_USER_ID)
  async getProfileByUserId(
    @Payload() userId: string,
  ): Promise<ProfileResponseDto> {
    return await this.profileService.getProfileByUserId(userId);
  }

  @MessagePattern(PROFILE_PATTERNS.PROFILE_UPDATE)
  async updateProfile(
    @Payload() payload: { updateProfileDto: UpdateProfileDto; userId: string },
  ): Promise<ProfileResponseDto> {
    return await this.profileService.updateProfile(
      payload.userId,
      payload.updateProfileDto,
    );
  }

  @MessagePattern(PROFILE_PATTERNS.PROFILE_DELETE)
  async deleteProfile(@Payload() userId: string): Promise<{ message: string }> {
    await this.profileService.deleteProfile(userId);
    return { message: 'Profile deleted successfully' };
  }

  @MessagePattern(PROFILE_PATTERNS.PROFILE_BIO_APPROVE)
  async approveBio(@Payload() userId: string): Promise<ProfileResponseDto> {
    return await this.profileService.approveBio(userId);
  }

  @MessagePattern(PROFILE_PATTERNS.PROFILE_BIO_REJECT)
  async rejectBio(@Payload() userId: string): Promise<ProfileResponseDto> {
    return await this.profileService.rejectBio(userId);
  }

  @MessagePattern(PROFILE_PATTERNS.PROFILE_BIO_PENDING)
  async getPendingBioApprovals() {
    return await this.profileService.getPendingBioApprovals();
  }
}
