import {
  BaseResponseDto,
  CreateProfileDto,
  MicroserviceClient,
  PendingBioApprovalDto,
  ProfileResponseDto,
  UpdateProfileDto,
  UserRole,
} from '@app/common';
import { MICROSERVICE_TOKENS, PROFILE_PATTERNS } from '@app/microservices';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequiresAuth } from '../auth/decorators/requiresAuth.decorator';
import { RequireRoles } from '../auth/decorators/roles.decorator';

/**
 * Profiles Controller for API Gateway
 *
 * This controller provides HTTP endpoints that forward requests to the User microservice profile patterns.
 * All responses are in the standardized BaseResponseDto format.
 *
 * Endpoints:
 * - POST /profiles - Create a new profile for current user
 * - GET /profiles/me - Get current user's profile
 * - GET /profiles/user/:userId - Get profile by user ID
 * - PUT /profiles/me - Update current user's profile
 * - DELETE /profiles/me - Delete current user's profile
 */
@Controller('profiles')
@RequiresAuth()
export class ProfilesController {
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
  ) {}

  /**
   * Create a new profile for current user
   * POST /profiles
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createProfile(
    @Body() createProfileDto: CreateProfileDto,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<ProfileResponseDto>> {
    return await this.microserviceClient.sendAndWrap<ProfileResponseDto>(
      this.userService,
      PROFILE_PATTERNS.PROFILE_CREATE,
      { createProfileDto, userId },
      { operation: 'create profile' },
    );
  }

  /**
   * Get current user's profile
   * GET /profiles/me
   */
  @Get('me')
  @HttpCode(HttpStatus.OK)
  async getMyProfile(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<ProfileResponseDto>> {
    return await this.microserviceClient.sendAndWrap<ProfileResponseDto>(
      this.userService,
      PROFILE_PATTERNS.PROFILE_FIND_BY_USER_ID,
      userId,
      { operation: 'get my profile' },
    );
  }

  /**
   * Get profile by user ID
   * GET /profiles/user/:userId
   */
  @Get('user/:userId')
  @HttpCode(HttpStatus.OK)
  async getProfileByUserId(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<ProfileResponseDto>> {
    return await this.microserviceClient.sendAndWrap<ProfileResponseDto>(
      this.userService,
      PROFILE_PATTERNS.PROFILE_FIND_BY_USER_ID,
      userId,
      { operation: 'get profile by user id' },
    );
  }

  /**
   * Update current user's profile
   * PUT /profiles/me
   */
  @Put('me')
  @HttpCode(HttpStatus.OK)
  async updateMyProfile(
    @Body() updateProfileDto: UpdateProfileDto,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<ProfileResponseDto>> {
    return await this.microserviceClient.sendAndWrap<ProfileResponseDto>(
      this.userService,
      PROFILE_PATTERNS.PROFILE_UPDATE,
      { updateProfileDto, userId },
      { operation: 'update my profile' },
    );
  }

  /**
   * Delete current user's profile
   * DELETE /profiles/me
   */
  @Delete('me')
  @HttpCode(HttpStatus.OK)
  async deleteMyProfile(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ message: string }>> {
    return await this.microserviceClient.sendAndWrap<{ message: string }>(
      this.userService,
      PROFILE_PATTERNS.PROFILE_DELETE,
      userId,
      { operation: 'delete my profile' },
    );
  }

  @Get('admin/bio/pending')
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  @HttpCode(HttpStatus.OK)
  async getPendingBioApprovals(): Promise<
    BaseResponseDto<PendingBioApprovalDto[]>
  > {
    return await this.microserviceClient.sendAndWrap<PendingBioApprovalDto[]>(
      this.userService,
      PROFILE_PATTERNS.PROFILE_BIO_PENDING,
      {},
      { operation: 'get pending bio approvals' },
    );
  }

  @Post('admin/bio/approve/:userId')
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  @HttpCode(HttpStatus.OK)
  async approveBio(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<ProfileResponseDto>> {
    return await this.microserviceClient.sendAndWrap<ProfileResponseDto>(
      this.userService,
      PROFILE_PATTERNS.PROFILE_BIO_APPROVE,
      userId,
      { operation: 'approve bio' },
    );
  }

  @Post('admin/bio/reject/:userId')
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  @HttpCode(HttpStatus.OK)
  async rejectBio(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<ProfileResponseDto>> {
    return await this.microserviceClient.sendAndWrap<ProfileResponseDto>(
      this.userService,
      PROFILE_PATTERNS.PROFILE_BIO_REJECT,
      userId,
      { operation: 'reject bio' },
    );
  }
}
