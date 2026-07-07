import {
  AdminDeleteUserDto,
  AdminUserListDto,
  AdminUserResponseDto,
  AdvancedUserSearchDto,
  BaseResponseDto,
  BulkActionResultDto,
  BulkUserActionDto,
  CreateVerificationSessionDto,
  DeleteAccountDto,
  DeleteAccountResponseDto,
  MicroserviceClient,
  UpdateUserRequestDto,
  UpdateUserStatusDto,
  UserDemographicsDto,
  UserDetailResponseDto,
  UserGrowthStatsDto,
  UserResponseDto,
  UserRole,
  UserStatisticsDto,
  VerificationSessionResponseDto,
} from '@app/common';
import { MICROSERVICE_TOKENS, USER_PATTERNS } from '@app/microservices';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequireRoles } from '../auth/decorators/roles.decorator';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { RolesGuard } from '../auth/guards/roles/roles.guard';

interface SearchUsersQueryDto {
  query?: string;
  location?: string;
  genderIdentities?: string | string[];
  relationshipStatuses?: string | string[];
  minAge?: number;
  maxAge?: number;
  limit?: number;
  offset?: number;
}

/**
 * Users Controller for API Gateway
 *
 * This controller provides HTTP endpoints that forward requests to the User microservice.
 * All responses are in the standardized BaseResponseDto format.
 */
@Controller('users')
@UseGuards(JwtGuard)
export class UsersController {
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async list(): Promise<BaseResponseDto<UserResponseDto[]>> {
    return await this.microserviceClient.sendAndWrap<UserResponseDto[]>(
      this.userService,
      USER_PATTERNS.USER_LIST,
      {},
      { operation: 'list users' },
    );
  }

  @Get('search')
  @HttpCode(HttpStatus.OK)
  async search(
    @Query() searchQuery: SearchUsersQueryDto,
    @CurrentUser('sub') currentUserId: string,
  ): Promise<BaseResponseDto<UserResponseDto[]>> {
    // Helper function to ensure array format
    const ensureArray = (
      value: string | string[] | undefined,
    ): string[] | undefined => {
      if (!value) return undefined;
      return Array.isArray(value) ? value : [value];
    };

    const searchDto = {
      query: searchQuery.query,
      location: searchQuery.location,
      genderIdentities: ensureArray(searchQuery.genderIdentities),
      relationshipStatuses: ensureArray(searchQuery.relationshipStatuses),
      minAge: searchQuery.minAge ? Number(searchQuery.minAge) : undefined,
      maxAge: searchQuery.maxAge ? Number(searchQuery.maxAge) : undefined,
      limit: searchQuery.limit ? Number(searchQuery.limit) : 20,
      offset: searchQuery.offset ? Number(searchQuery.offset) : 0,
      excludeUserId: currentUserId, // Exclude current user from results
    };

    return await this.microserviceClient.sendAndWrap<UserResponseDto[]>(
      this.userService,
      USER_PATTERNS.USER_SEARCH,
      searchDto,
      { operation: 'search users' },
    );
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findById(
    @Param('id') id: string,
    @CurrentUser('sub') requestingUserId: string,
  ): Promise<BaseResponseDto<UserResponseDto>> {
    return await this.microserviceClient.sendAndWrap<UserResponseDto>(
      this.userService,
      USER_PATTERNS.USER_FIND_BY_ID,
      { id, requestingUserId },
      { operation: 'find user by id' },
    );
  }

  @Get('slug/:slug')
  @HttpCode(HttpStatus.OK)
  async findBySlug(
    @Param('slug') slug: string,
    @CurrentUser('sub') requestingUserId: string,
  ): Promise<BaseResponseDto<UserResponseDto>> {
    return await this.microserviceClient.sendAndWrap<UserResponseDto>(
      this.userService,
      USER_PATTERNS.USER_FIND_BY_SLUG,
      { slug, requestingUserId },
      { operation: 'find user by slug' },
    );
  }

  @Patch('me')
  @HttpCode(HttpStatus.OK)
  async updateCurrentUser(
    @CurrentUser('sub') userId: string,
    @Body() updateUserDto: UpdateUserRequestDto,
  ): Promise<BaseResponseDto<UserResponseDto>> {
    return await this.microserviceClient.sendAndWrap<UserResponseDto>(
      this.userService,
      USER_PATTERNS.USER_UPDATE,
      { id: userId, updateUserDto },
      { operation: 'update current user' },
    );
  }

  // 🆕 Admin User Management Endpoints

  @Get('admin/list')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async getAdminUserList(
    @Query() query: AdminUserListDto,
  ): Promise<BaseResponseDto<AdminUserResponseDto[]>> {
    // Convert string query params to proper types
    const processedQuery: AdminUserListDto = {
      ...query,
      limit: query.limit ? Number(query.limit) : undefined,
      offset: query.offset ? Number(query.offset) : undefined,
    };

    return await this.microserviceClient.sendAndWrap<AdminUserResponseDto[]>(
      this.userService,
      USER_PATTERNS.ADMIN_GET_USER_LIST,
      processedQuery,
      { operation: 'get admin user list' },
    );
  }

  @Patch('admin/:userId/status')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async updateUserStatus(
    @Param('userId') userId: string,
    @Body() updateStatusDto: UpdateUserStatusDto,
    @CurrentUser('sub') adminId: string,
  ): Promise<BaseResponseDto<UserResponseDto>> {
    return await this.microserviceClient.sendAndWrap<UserResponseDto>(
      this.userService,
      USER_PATTERNS.ADMIN_UPDATE_USER_STATUS,
      { userId, updateStatusDto, adminId },
      { operation: 'update user status' },
    );
  }

  @Patch('admin/:userId/identity-verification')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async updateIdentityVerification(
    @Param('userId') userId: string,
    @Body() body: { identityVerified: boolean; verificationMethod: string },
    @CurrentUser('sub') adminId: string,
  ): Promise<BaseResponseDto<UserResponseDto>> {
    return await this.microserviceClient.sendAndWrap<UserResponseDto>(
      this.userService,
      USER_PATTERNS.ADMIN_UPDATE_IDENTITY_VERIFICATION,
      {
        userId,
        identityVerified: body.identityVerified,
        verificationMethod: body.verificationMethod,
        adminId
      },
      { operation: 'update identity verification' },
    );
  }

  @Get('admin/pending/count')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async getPendingUsersCount(): Promise<BaseResponseDto<{ count: number }>> {
    return await this.microserviceClient.sendAndWrap<{ count: number }>(
      this.userService,
      USER_PATTERNS.ADMIN_GET_PENDING_COUNT,
      {},
      { operation: 'get pending users count' },
    );
  }

  @Get('admin/status/:status')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async getUsersByStatus(
    @Param('status') status: string,
    @Query('limit') limit?: string,
  ): Promise<BaseResponseDto<AdminUserResponseDto[]>> {
    return await this.microserviceClient.sendAndWrap<AdminUserResponseDto[]>(
      this.userService,
      USER_PATTERNS.ADMIN_GET_USERS_BY_STATUS,
      { status, limit: limit ? Number(limit) : undefined },
      { operation: 'get users by status' },
    );
  }

  // ============================================================================
  // Enhanced Admin Endpoints
  // ============================================================================

  @Get('admin/:userId/detail')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async getAdminUserDetail(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<UserDetailResponseDto>> {
    return await this.microserviceClient.sendAndWrap<UserDetailResponseDto>(
      this.userService,
      USER_PATTERNS.ADMIN_GET_USER_DETAIL,
      { userId },
      { operation: 'get admin user detail' },
    );
  }

  @Get('admin/statistics')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async getUserStatistics(): Promise<BaseResponseDto<UserStatisticsDto>> {
    return await this.microserviceClient.sendAndWrap<UserStatisticsDto>(
      this.userService,
      USER_PATTERNS.ADMIN_GET_USER_STATISTICS,
      {},
      { operation: 'get user statistics' },
    );
  }

  @Get('admin/growth-stats')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async getUserGrowthStats(
    @Query('days') days?: string,
  ): Promise<BaseResponseDto<UserGrowthStatsDto[]>> {
    return await this.microserviceClient.sendAndWrap<UserGrowthStatsDto[]>(
      this.userService,
      USER_PATTERNS.ADMIN_GET_USER_GROWTH_STATS,
      { days: days ? Number(days) : undefined },
      { operation: 'get user growth stats' },
    );
  }

  @Get('admin/demographics')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async getUserDemographics(): Promise<BaseResponseDto<UserDemographicsDto>> {
    return await this.microserviceClient.sendAndWrap<UserDemographicsDto>(
      this.userService,
      USER_PATTERNS.ADMIN_GET_USER_DEMOGRAPHICS,
      {},
      { operation: 'get user demographics' },
    );
  }

  @Post('admin/search')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async advancedUserSearch(
    @Body() searchDto: AdvancedUserSearchDto,
  ): Promise<BaseResponseDto<AdminUserResponseDto[]>> {
    return await this.microserviceClient.sendAndWrap<AdminUserResponseDto[]>(
      this.userService,
      USER_PATTERNS.ADMIN_ADVANCED_USER_SEARCH,
      searchDto,
      { operation: 'advanced user search' },
    );
  }

  @Post('admin/bulk-action')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async bulkUserAction(
    @Body() bulkActionDto: BulkUserActionDto,
    @CurrentUser('sub') adminId: string,
  ): Promise<BaseResponseDto<BulkActionResultDto>> {
    return await this.microserviceClient.sendAndWrap<BulkActionResultDto>(
      this.userService,
      USER_PATTERNS.ADMIN_BULK_USER_ACTION,
      { bulkActionDto, adminId },
      { operation: 'bulk user action' },
    );
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  async deleteMyAccount(
    @CurrentUser('sub') userId: string,
    @Body() deleteAccountDto: DeleteAccountDto,
  ): Promise<BaseResponseDto<DeleteAccountResponseDto>> {
    return await this.microserviceClient.sendAndWrap<DeleteAccountResponseDto>(
      this.userService,
      USER_PATTERNS.USER_DELETE_SELF,
      {
        userId,
        password: deleteAccountDto.password,
        reason: deleteAccountDto.reason,
      },
      { operation: 'delete account' },
    );
  }

  @Delete('admin/:userId')
  @UseGuards(RolesGuard)
  @RequireRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async deleteUserByAdmin(
    @Param('userId') userId: string,
    @CurrentUser('sub') adminId: string,
    @Body() adminDeleteDto: AdminDeleteUserDto,
  ): Promise<BaseResponseDto<DeleteAccountResponseDto>> {
    return await this.microserviceClient.sendAndWrap<DeleteAccountResponseDto>(
      this.userService,
      { cmd: 'admin_delete_user' },
      {
        userId,
        adminId,
        reason: adminDeleteDto.reason,
        adminNotes: adminDeleteDto.adminNotes,
      },
      { operation: 'admin delete user' },
    );
  }

  // ============================================================================
  // Stripe Identity Verification Endpoints
  // ============================================================================

  @Post('identity-verification/create-session')
  @UseGuards(JwtGuard)
  @HttpCode(HttpStatus.OK)
  async createVerificationSession(
    @CurrentUser('sub') userId: string,
    @Body() body: { returnUrl?: string },
  ): Promise<BaseResponseDto<VerificationSessionResponseDto>> {
    const dto: CreateVerificationSessionDto = {
      userId,
      returnUrl: body.returnUrl,
    };

    return await this.microserviceClient.sendAndWrap<VerificationSessionResponseDto>(
      this.userService,
      USER_PATTERNS.USER_CREATE_VERIFICATION_SESSION,
      dto,
      { operation: 'create verification session' },
    );
  }

  @Post('identity-verification/verify-session')
  @UseGuards(JwtGuard)
  @HttpCode(HttpStatus.OK)
  async verifySession(
    @Body() body: { sessionId: string },
  ): Promise<BaseResponseDto<{ message: string; verified: boolean }>> {
    return await this.microserviceClient.sendAndWrap<{ message: string; verified: boolean }>(
      this.userService,
      USER_PATTERNS.USER_VERIFY_IDENTITY_SESSION,
      body,
      { operation: 'verify identity session' },
    );
  }
}
