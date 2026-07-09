import {
  AdminUserListDto,
  AdminUserResponseDto,
  AdvancedUserSearchDto,
  BulkActionResultDto,
  BulkUserActionDto,
  UpdateUserStatusDto,
  UserDemographicsDto,
  UserDetailResponseDto,
  UserGrowthStatsDto,
  UserResponseDto,
  UserStatisticsDto,
  UserStatus,
} from '@app/common';
import { DeleteAccountResponseDto } from '@app/common/dto/user/delete-account.dto';
import { USER_PATTERNS } from '@app/microservices';
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';

import { CreateUserDto } from '@app/common/dto/user/create-user.dto';
import { SearchUsersDto } from './dto/search-users.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

/**
 * Users Controller for User Microservice
 *
 * This controller handles all user-related message patterns.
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
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @MessagePattern(USER_PATTERNS.USER_CREATE)
  async create(
    @Payload() createUserDto: CreateUserDto,
  ): Promise<UserResponseDto> {
    return await this.usersService.create(createUserDto);
  }

  @MessagePattern(USER_PATTERNS.USER_FIND_BY_ID)
  async findById(
    @Payload() payload: string | { id: string; requestingUserId?: string },
  ): Promise<UserResponseDto> {
    // Support both legacy string format and new object format for backwards compatibility
    const id = typeof payload === 'string' ? payload : payload.id;
    const requestingUserId =
      typeof payload === 'object' ? payload.requestingUserId : undefined;

    if (!id) {
      throw new Error('User ID is required');
    }

    return await this.usersService.findById(id, requestingUserId);
  }

  @MessagePattern(USER_PATTERNS.USER_UPDATE)
  async update(
    @Payload() payload: { id: string; updateUserDto: UpdateUserDto },
  ): Promise<UserResponseDto> {
    return await this.usersService.updateUser(
      payload.id,
      payload.updateUserDto,
    );
  }

  @MessagePattern(USER_PATTERNS.USER_DELETE)
  async delete(@Payload() id: string): Promise<{ message: string }> {
    await this.usersService.deleteUser(id);
    return { message: 'User deleted successfully' };
  }

  @MessagePattern(USER_PATTERNS.USER_DELETE_SELF)
  async deleteSelf(
    @Payload() payload: { userId: string; password: string; reason?: string },
  ): Promise<DeleteAccountResponseDto> {
    return await this.usersService.deleteUserSelf(
      payload.userId,
      payload.password,
      payload.reason,
    );
  }

  @MessagePattern(USER_PATTERNS.USER_FIND_BY_EMAIL)
  async findByEmail(@Payload() email: string): Promise<UserResponseDto> {
    return await this.usersService.findByEmail(email);
  }

  @MessagePattern(USER_PATTERNS.USER_FIND_BY_SLUG)
  async findBySlug(
    @Payload() payload: string | { slug: string; requestingUserId?: string },
  ): Promise<UserResponseDto> {
    // Support both legacy string format and new object format for backwards compatibility
    const slug = typeof payload === 'string' ? payload : payload.slug;
    const requestingUserId =
      typeof payload === 'object' ? payload.requestingUserId : undefined;

    if (!slug) {
      throw new Error('User slug is required');
    }

    return await this.usersService.findBySlug(slug, requestingUserId);
  }

  @MessagePattern(USER_PATTERNS.USER_LIST)
  async list(): Promise<UserResponseDto[]> {
    return await this.usersService.list();
  }

  @MessagePattern(USER_PATTERNS.USER_GET_FOR_TESTING)
  async getUsersForTesting(
    @Payload() data: { currentUserId: string; limit?: number },
  ): Promise<
    Array<{
      id: string;
      email: string;
      name: string;
      isCurrentUser: boolean;
    }>
  > {
    return await this.usersService.getUsersForTesting(
      data.currentUserId,
      data.limit,
    );
  }

  @MessagePattern(USER_PATTERNS.USER_SEARCH)
  async search(
    @Payload() searchDto: SearchUsersDto,
  ): Promise<UserResponseDto[]> {
    return await this.usersService.search(searchDto);
  }

  @MessagePattern(USER_PATTERNS.USER_BULK_FIND_BY_IDS)
  async bulkLookupUsers(
    @Payload() userIds: string[],
  ): Promise<UserResponseDto[]> {
    return await this.usersService.bulkLookupUsers(userIds);
  }

  // 🆕 Admin User Management Endpoints

  @MessagePattern(USER_PATTERNS.ADMIN_GET_USER_LIST)
  async getAdminUserList(
    @Payload() adminListDto: AdminUserListDto,
  ): Promise<AdminUserResponseDto[]> {
    return await this.usersService.getAdminUserList(adminListDto);
  }

  @MessagePattern(USER_PATTERNS.ADMIN_UPDATE_USER_STATUS)
  async updateUserStatus(
    @Payload()
    payload: {
      userId: string;
      updateStatusDto: UpdateUserStatusDto;
      adminId: string;
    },
  ): Promise<UserResponseDto> {
    return await this.usersService.updateUserStatus(
      payload.userId,
      payload.updateStatusDto,
      payload.adminId,
    );
  }

  @MessagePattern(USER_PATTERNS.ADMIN_UPDATE_IDENTITY_VERIFICATION)
  async updateIdentityVerification(
    @Payload()
    payload: {
      userId: string;
      identityVerified: boolean;
      verificationMethod: string;
      adminId: string;
    },
  ): Promise<UserResponseDto> {
    return await this.usersService.updateIdentityVerification(
      payload.userId,
      payload.identityVerified,
      payload.verificationMethod,
      payload.adminId,
    );
  }

  @MessagePattern({ cmd: 'admin_delete_user' })
  async deleteUserByAdmin(
    @Payload()
    payload: {
      userId: string;
      adminId: string;
      reason: string;
      adminNotes?: string;
    },
  ): Promise<DeleteAccountResponseDto> {
    return await this.usersService.deleteUserByAdmin(
      payload.userId,
      payload.adminId,
      payload.reason,
      payload.adminNotes,
    );
  }

  @MessagePattern(USER_PATTERNS.ADMIN_GET_PENDING_COUNT)
  async getPendingUsersCount(): Promise<{ count: number }> {
    const count = await this.usersService.getPendingUsersCount();
    return { count };
  }

  @MessagePattern(USER_PATTERNS.ADMIN_GET_USERS_BY_STATUS)
  async getUsersByStatus(
    @Payload() payload: { status: string; limit?: number },
  ): Promise<AdminUserResponseDto[]> {
    return await this.usersService.getUsersByStatus(
      payload.status as UserStatus,
      payload.limit,
    );
  }

  // ============================================================================
  // Enhanced Admin Controller Methods
  // ============================================================================

  @MessagePattern(USER_PATTERNS.ADMIN_GET_USER_DETAIL)
  async getAdminUserDetail(
    @Payload() payload: { userId: string },
  ): Promise<UserDetailResponseDto> {
    return await this.usersService.getAdminUserDetail(payload.userId);
  }

  @MessagePattern(USER_PATTERNS.ADMIN_GET_USER_STATISTICS)
  async getUserStatistics(): Promise<UserStatisticsDto> {
    return await this.usersService.getUserStatistics();
  }

  @MessagePattern(USER_PATTERNS.ADMIN_GET_USER_GROWTH_STATS)
  async getUserGrowthStats(
    @Payload() payload: { days?: number },
  ): Promise<UserGrowthStatsDto[]> {
    return await this.usersService.getUserGrowthStats(payload.days);
  }

  @MessagePattern(USER_PATTERNS.ADMIN_GET_USER_DEMOGRAPHICS)
  async getUserDemographics(): Promise<UserDemographicsDto> {
    return await this.usersService.getUserDemographics();
  }

  @MessagePattern(USER_PATTERNS.ADMIN_ADVANCED_USER_SEARCH)
  async advancedUserSearch(
    @Payload() searchDto: AdvancedUserSearchDto,
  ): Promise<AdminUserResponseDto[]> {
    return await this.usersService.advancedUserSearch(searchDto);
  }

  @MessagePattern(USER_PATTERNS.ADMIN_BULK_USER_ACTION)
  async bulkUserAction(
    @Payload() payload: { bulkActionDto: BulkUserActionDto; adminId: string },
  ): Promise<BulkActionResultDto> {
    return await this.usersService.bulkUserAction(
      payload.bulkActionDto,
      payload.adminId,
    );
  }

  @MessagePattern({ cmd: 'update_email_verified' })
  async updateEmailVerified(
    @Payload() payload: { userId: string; emailVerified: boolean },
  ): Promise<{ success: boolean }> {
    await this.usersService.updateEmailVerified(payload.userId, payload.emailVerified);
    return { success: true };
  }
}
