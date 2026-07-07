import { AUTH_PATTERNS, MICROSERVICE_TOKENS } from '@app/microservices';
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
  UserStatisticsDto,
} from '@app/common/dto/user/admin-user-management.dto';
import { CreateUserDto } from '@app/common/dto/user/create-user.dto';
import { DeleteAccountResponseDto } from '@app/common/dto/user/delete-account.dto';
import { UserResponseDto } from '@app/common/dto/user/user-response.dto';
import { UserStatus } from '@app/common/enums/user-status.enum';
import { IUser } from '@app/common/interfaces/user.interface';
import { MicroserviceClient } from '@app/common/utils/microservice-client.util';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../database/prisma.service';
import {
  Prisma,
  Profile as PrismaProfile,
  User as PrismaUser,
} from '../generated/prisma';
import { UserMapper } from '../mappers/user.mapper';
import { PaymentService } from '../payment/payment.service';
import { SearchUsersDto } from './dto/search-users.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentService: PaymentService,
    @Inject(MICROSERVICE_TOKENS.AUTH_SERVICE)
    private readonly authClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.SOCIAL_SERVICE)
    private readonly socialClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.NOTIFICATION_SERVICE)
    private readonly notificationClient: ClientProxy,
  ) {}

  /**
   * Filters sensitive information for non-owner visitors.
   * CONFIDENTIAL fields (hidden from others): fullName, email, phoneNumber, dateOfBirth
   * PUBLIC fields: nickname, profile fields (based on privacy settings)
   */
  private sanitizeUserForPublic(
    user: PrismaUser & { profile: PrismaProfile | null },
    requestingUserId: string | null,
    isAdmin: boolean = false,
  ): PrismaUser & { profile: PrismaProfile | null; age?: number } {
    const isOwnProfile = requestingUserId === user.id;

    if (isOwnProfile || isAdmin) {
      return {
        ...user,
        age: UserMapper.calculateAge(user.dateOfBirth),
      };
    }

    const age = user.profile?.showAge
      ? UserMapper.calculateAge(user.dateOfBirth)
      : undefined;

    const sanitizedProfile = user.profile
      ? {
          ...user.profile,
          bio: user.identityVerified ? user.profile.bio : null,
          pendingBio: null,
          location: user.profile.showLocation ? user.profile.location : null,
          genderIdentity: user.profile.showGenderIdentity
            ? user.profile.genderIdentity
            : null,
          sexualOrientation: user.profile.showSexualOrientation
            ? user.profile.sexualOrientation
            : null,
          relationshipStatus: user.profile.showRelationshipStatus
            ? user.profile.relationshipStatus
            : null,
          lookingFor: user.profile.showLookingFor
            ? user.profile.lookingFor
            : [],
          libidoLevel: user.profile.showLibidoLevel
            ? user.profile.libidoLevel
            : null,
        }
      : null;

    return {
      ...user,
      fullName: '',
      email: '',
      phoneNumber: null,
      dateOfBirth: new Date(0),
      age,
      profile: sanitizedProfile,
    };
  }

  async create(createUserDto: Omit<CreateUserDto, 'slug'>) {
    // Normalize email before processing
    const normalizedEmail = createUserDto.email.toLowerCase().trim();
    const normalizedUserDto = {
      ...createUserDto,
      email: normalizedEmail,
    };

    this.logger.log('Creating user with data:', normalizedUserDto);

    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const slug = await this.generateSlug(normalizedUserDto.nickname);

    const user = await this.prisma.user.create({
      data: {
        ...normalizedUserDto,
        slug,
      },
      include: {
        profile: true,
      },
    });

    this.logger.log('User created:', user);

    const userResponse: IUser = UserMapper.toIUser(user);
    return UserResponseDto.fromUser(userResponse);
  }

  async findById(
    id: string,
    requestingUserId?: string,
  ): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: {
        id,
      },
      include: {
        profile: true,
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const sanitizedUser = this.sanitizeUserForPublic(
      user,
      requestingUserId ?? null,
    );
    const userResponse: IUser = UserMapper.toIUser(sanitizedUser);

    return UserResponseDto.fromUser(userResponse);
  }

  async findByEmail(email: string): Promise<UserResponseDto> {
    // Normalize email for consistent lookup
    const normalizedEmail = email.toLowerCase().trim();

    const user = await this.prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
      include: {
        profile: true,
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const userResponse: IUser = UserMapper.toIUser(user);

    return UserResponseDto.fromUser(userResponse);
  }

  async findBySlug(
    slug: string,
    requestingUserId?: string,
  ): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: {
        slug,
      },
      include: {
        profile: true,
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const sanitizedUser = this.sanitizeUserForPublic(
      user,
      requestingUserId ?? null,
    );
    const userResponse: IUser = UserMapper.toIUser(sanitizedUser);

    return UserResponseDto.fromUser(userResponse);
  }

  async list(): Promise<UserResponseDto[]> {
    const users = await this.prisma.user.findMany({
      include: {
        profile: true,
      },
    });
    return users.map(user => {
      const userResponse: IUser = UserMapper.toIUser(user);

      return UserResponseDto.fromUser(userResponse);
    });
  }

  /**
   * Get users for notification testing
   * Returns users in a format suitable for notification testing UI
   */
  async getUsersForTesting(
    currentUserId: string,
    limit: number = 10,
  ): Promise<
    Array<{
      id: string;
      email: string;
      name: string;
      isCurrentUser: boolean;
    }>
  > {
    const users = await this.prisma.user.findMany({
      take: limit,
      include: {
        profile: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return users.map(user => {
      return {
        id: user.id,
        email: user.email,
        name: user.nickname, // Use nickname as display name
        isCurrentUser: user.id === currentUserId,
      };
    });
  }

  async search(searchDto: SearchUsersDto): Promise<UserResponseDto[]> {
    this.logger.log('Searching users with filters:', searchDto);

    const {
      query,
      location,
      genderIdentities,
      relationshipStatuses,
      minAge,
      maxAge,
      limit = 20,
      offset = 0,
      excludeUserId,
    } = searchDto;

    const andConditions: Prisma.UserWhereInput[] = [
      // Exclude the current user if specified
      ...(excludeUserId ? [{ id: { not: excludeUserId } }] : []),
      // Only return active, non-blocked users with searchable profiles
      { isActive: true },
      { isBlocked: false },
      { profile: { searchable: true } },
    ];

    // Text search on nickname only (respecting privacy - fullName is confidential)
    if (query) {
      andConditions.push({
        nickname: { contains: query, mode: 'insensitive' },
      });
    }

    // Age filter
    if (minAge || maxAge) {
      const now = new Date();
      const currentYear = now.getFullYear();

      const dateOfBirthFilter: Prisma.DateTimeFilter = {};

      if (maxAge) {
        const minBirthYear = currentYear - maxAge;
        dateOfBirthFilter.gte = new Date(`${minBirthYear}-01-01`);
      }

      if (minAge) {
        const maxBirthYear = currentYear - minAge;
        dateOfBirthFilter.lte = new Date(`${maxBirthYear}-12-31`);
      }

      andConditions.push({ dateOfBirth: dateOfBirthFilter });
    }

    // Profile filters
    const profileFilters: Prisma.ProfileWhereInput = {};

    if (location) {
      profileFilters.location = { contains: location, mode: 'insensitive' };
      profileFilters.showLocation = true; // Only show users who have location visible
    }

    if (genderIdentities && genderIdentities.length > 0) {
      profileFilters.genderIdentity = { in: genderIdentities as any };
      profileFilters.showGenderIdentity = true; // Only show users who have gender visible
    }

    if (relationshipStatuses && relationshipStatuses.length > 0) {
      profileFilters.relationshipStatus = { in: relationshipStatuses as any };
      profileFilters.showRelationshipStatus = true; // Only show users who have relationship status visible
    }

    // Apply profile filters
    if (Object.keys(profileFilters).length > 0) {
      andConditions.push({ profile: profileFilters });
    }

    const users = await this.prisma.user.findMany({
      where: { AND: andConditions },
      take: limit,
      skip: offset,
      orderBy: [{ nickname: 'asc' }],
      include: {
        profile: true,
      },
    });

    this.logger.log(`Found ${users.length} users with applied filters`);

    return users.map(user => {
      const userResponse: IUser = UserMapper.toIUser(user);
      return UserResponseDto.fromUser(userResponse);
    });
  }

  async updateUser(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    // If nickname is being updated, regenerate slug
    let slug: string | undefined;
    if (
      updateUserDto.nickname &&
      updateUserDto.nickname !== existingUser.nickname
    ) {
      slug = await this.generateSlug(updateUserDto.nickname);
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...updateUserDto,
        ...(slug && { slug }), // Only update slug if it was regenerated
      },
      include: {
        profile: true,
      },
    });

    const userResponse: IUser = UserMapper.toIUser(user);

    return UserResponseDto.fromUser(userResponse);
  }

  async deleteUserSelf(
    userId: string,
    password: string,
    reason?: string,
  ): Promise<DeleteAccountResponseDto> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const authUserResult = await this.microserviceClient.sendSafe<{
      password: string;
    }>(
      this.authClient,
      AUTH_PATTERNS.AUTH_GET_USER_PASSWORD,
      { userId },
      { operation: 'verify password for account deletion' },
    );

    if (!authUserResult.success || !authUserResult.data) {
      throw new BadRequestException('Failed to verify password');
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      authUserResult.data.password,
    );

    if (!isPasswordValid) {
      throw new BadRequestException('Invalid password');
    }

    return this.deleteUserAccount(
      userId,
      'self',
      reason ?? 'User requested account deletion',
    );
  }

  async deleteUserByAdmin(
    userId: string,
    adminId: string,
    reason: string,
    adminNotes?: string,
  ): Promise<DeleteAccountResponseDto> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const fullReason = adminNotes
      ? `${reason} - Admin notes: ${adminNotes}`
      : reason;
    return this.deleteUserAccount(userId, adminId, fullReason);
  }

  private async deleteUserAccount(
    userId: string,
    deletedBy: string,
    deletionReason: string,
  ): Promise<DeleteAccountResponseDto> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.logger.log(
      `Starting account deletion for user ${userId} by ${deletedBy}`,
    );

    try {
      await this.paymentService.cancelSubscription(userId);
    } catch (error) {
      this.logger.warn(
        `Failed to cancel subscription for user ${userId}: ${error}`,
      );
    }

    await this.cleanupOtherServices(userId);

    const deletionLog = await this.prisma.$transaction(async tx => {
      const log = await tx.userDeletionLog.create({
        data: {
          userId,
          email: user.email,
          deletedBy,
          deletionReason,
          deletionType:
            deletedBy === 'self' ? 'user-requested' : 'admin-banned',
        },
      });

      await tx.user.delete({ where: { id: userId } });

      return log;
    });

    this.logger.log(
      `User ${userId} account deleted successfully. Log ID: ${deletionLog.id}`,
    );

    return {
      success: true,
      message: 'Account deleted successfully',
      deletionLogId: deletionLog.id,
      deletedAt: deletionLog.createdAt,
    };
  }

  private async cleanupOtherServices(userId: string): Promise<void> {
    const cleanupData = { userId };

    // Auth cleanup is mandatory - without it, email remains blocked
    const authResult = await this.microserviceClient.sendSafe(
      this.authClient,
      AUTH_PATTERNS.AUTH_CLEANUP_USER_DATA,
      cleanupData,
      { operation: 'cleanup auth data', timeout: 10000 },
    );

    if (!authResult.success) {
      this.logger.error(
        `Auth cleanup failed for user ${userId}: ${authResult.error}`,
      );
      throw new InternalServerErrorException(
        'Failed to cleanup authentication data - account deletion aborted',
      );
    }

    // Social and notification cleanups are optional
    try {
      await this.microserviceClient.sendSafe(
        this.socialClient,
        { cmd: 'social_cleanup_user_data' },
        cleanupData,
        { operation: 'cleanup social data', timeout: 15000 },
      );
    } catch (error) {
      this.logger.warn(`Social cleanup failed for user ${userId}: ${error}`);
    }

    try {
      await this.microserviceClient.sendSafe(
        this.notificationClient,
        { cmd: 'notification_cleanup_user_data' },
        cleanupData,
        { operation: 'cleanup notification data', timeout: 10000 },
      );
    } catch (error) {
      this.logger.warn(
        `Notification cleanup failed for user ${userId}: ${error}`,
      );
    }
  }

  async deleteUser(id: string): Promise<void> {
    await this.deleteUserAccount(id, 'system', 'Legacy delete method');
  }

  async bulkLookupUsers(userIds: string[]): Promise<UserResponseDto[]> {
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      include: {
        profile: true,
      },
    });
    return users.map(user => {
      const userResponse: IUser = UserMapper.toIUser(user);
      return UserResponseDto.fromUser(userResponse);
    });
  }

  // 🆕 Admin Methods for User Management

  /**
   * Get users for admin management with filtering and pagination
   */
  async getAdminUserList(
    adminListDto: AdminUserListDto,
  ): Promise<AdminUserResponseDto[]> {
    const { status, search, limit = 50, offset = 0 } = adminListDto;

    const where: Prisma.UserWhereInput = {};

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { nickname: { contains: search, mode: 'insensitive' } },
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const users = await this.prisma.user.findMany({
      where,
      take: limit,
      skip: offset,
      orderBy: [
        { status: 'asc' }, // PENDING users first
        { createdAt: 'desc' },
      ],
      include: {
        profile: true,
      },
    });

    return users.map(user => this.mapToAdminUserResponse(user));
  }

  /**
   * Update user status (approve/reject by admin)
   */
  async updateUserStatus(
    userId: string,
    updateStatusDto: UpdateUserStatusDto,
    adminId: string,
  ): Promise<UserResponseDto> {
    this.logger.log(
      `Admin ${adminId} updating user ${userId} status to ${updateStatusDto.status}`,
    );

    const existingUser = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    // Update user status and related fields
    const updateData: Prisma.UserUpdateInput = {
      status: updateStatusDto.status,
      updatedAt: new Date(),
    };

    // Set isActive based on status
    if (updateStatusDto.status === UserStatus.ACTIVE) {
      updateData.isActive = true;
      updateData.isBlocked = false;
    } else if (updateStatusDto.status === UserStatus.BLOCKED) {
      updateData.isActive = false;
      updateData.isBlocked = true;
    } else {
      updateData.isActive = false;
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      include: {
        profile: true,
      },
    });

    // 🆕 TODO: Send email notification to user about status change
    // await this.emailService.sendStatusChangeNotification(updatedUser, updateStatusDto);

    this.logger.log(
      `User ${userId} status updated to ${updateStatusDto.status} by admin ${adminId}`,
    );

    const userResponse: IUser = UserMapper.toIUser(updatedUser);
    return UserResponseDto.fromUser(userResponse);
  }

  /**
   * Get pending users count for admin dashboard
   */
  async getPendingUsersCount(): Promise<number> {
    return await this.prisma.user.count({
      where: { status: UserStatus.PENDING },
    });
  }

  /**
   * Get users by status for admin filtering
   */
  async getUsersByStatus(
    status: UserStatus,
    limit = 20,
  ): Promise<AdminUserResponseDto[]> {
    const users = await this.prisma.user.findMany({
      where: { status },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        profile: true,
      },
    });

    return users.map(user => this.mapToAdminUserResponse(user));
  }

  /**
   * Update user identity verification status (admin action)
   */
  async updateIdentityVerification(
    userId: string,
    identityVerified: boolean,
    verificationMethod: string,
    adminId: string,
  ): Promise<UserResponseDto> {
    this.logger.log(
      `Admin ${adminId} updating user ${userId} identity verification to ${identityVerified}`,
    );

    const existingUser = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    const updateData: Prisma.UserUpdateInput = {
      identityVerified,
      identityVerifiedAt: identityVerified ? new Date() : null,
      identityVerificationMethod: identityVerified ? verificationMethod : null,
      updatedAt: new Date(),
    };

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      include: {
        profile: true,
      },
    });

    this.logger.log(
      `User ${userId} identity verification updated to ${identityVerified} by admin ${adminId}`,
    );

    const userResponse: IUser = UserMapper.toIUser(updatedUser);
    return UserResponseDto.fromUser(userResponse);
  }

  private mapToAdminUserResponse(
    user: PrismaUser & { profile?: PrismaProfile | null },
  ): AdminUserResponseDto {
    const hasProfile = !!user.profile;
    let profileCompleteness = 0;

    if (hasProfile && user.profile) {
      const fields = ['bio', 'location'];
      const completedFields = fields.filter(field => {
        const value = user.profile![field as keyof PrismaProfile];
        return value !== null && value !== '';
      });
      profileCompleteness = Math.round(
        (completedFields.length / fields.length) * 100,
      );
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      nickname: user.nickname,
      status: user.status as UserStatus,
      isActive: user.isActive,
      isBlocked: user.isBlocked,
      emailVerified: user.emailVerified,
      phoneNumberVerified: user.phoneNumberVerified,
      identityVerified: user.identityVerified,
      identityVerifiedAt: user.identityVerifiedAt ?? undefined,
      identityVerificationMethod: user.identityVerificationMethod ?? undefined,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender ?? '',
      pronouns: user.pronouns ?? '',
      phoneNumber: user.phoneNumber ?? undefined,
      slug: user.slug,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      hasProfile,
      profileCompleteness,
      lastActiveAt: user.profile?.lastActiveAt ?? undefined,
      profileViews: user.profile?.profileViews ?? 0,
      // Default social stats - will be enhanced with actual data
      friendsCount: 0,
      followersCount: 0,
      followingCount: 0,
      // Default activity metrics - will be enhanced with actual data
      postsCount: 0,
      commentsCount: 0,
      reactionsCount: 0,
      // Default moderation history - will be enhanced with actual data
      moderationFlags: 0,
      contentViolations: 0,
      // Profile data
      profile:
        hasProfile && user.profile
          ? {
              id: user.profile.id,
              profilePictureUrl: user.profile.profilePictureUrl ?? undefined,
              coverPictureUrl: user.profile.coverPictureUrl ?? undefined,
              bio: user.profile.bio ?? undefined,
              location: user.profile.location ?? undefined,
              allowMessagesFrom: user.profile.allowMessagesFrom as string[],
              showOnlineStatus: user.profile.showOnlineStatus,
              showAge: user.profile.showAge,
              showLocation: user.profile.showLocation,
              searchable: user.profile.searchable,
              // Identity fields
              genderIdentity: user.profile.genderIdentity ?? undefined,
              sexualOrientation: user.profile.sexualOrientation ?? undefined,
              relationshipStatus: user.profile.relationshipStatus ?? undefined,
              lookingFor: user.profile.lookingFor,
              libidoLevel: user.profile.libidoLevel ?? undefined,
              // Privacy settings for identity fields
              showGenderIdentity: user.profile.showGenderIdentity,
              showSexualOrientation: user.profile.showSexualOrientation,
              showRelationshipStatus: user.profile.showRelationshipStatus,
              showLookingFor: user.profile.showLookingFor,
              showLibidoLevel: user.profile.showLibidoLevel,
            }
          : undefined,
    };
  }

  // ============================================================================
  // Enhanced Admin Methods
  // ============================================================================

  /**
   * Get detailed user information for admin view
   */
  async getAdminUserDetail(userId: string): Promise<UserDetailResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const baseUserData = this.mapToAdminUserResponse(user);

    // TODO: Implement actual data fetching from other services
    return {
      ...baseUserData,
      sessions: [], // TODO: Fetch from auth service
      recentActivity: [], // TODO: Implement activity tracking
      moderationHistory: [], // TODO: Fetch from social service
      socialConnections: {
        friendsCount: 0,
        followersCount: 0,
        followingCount: 0,
        mutualConnections: 0,
      },
      contentStats: {
        postsCount: 0,
        commentsCount: 0,
        reactionsGiven: 0,
        reactionsReceived: 0,
        sharesCount: 0,
      },
    };
  }

  /**
   * Get comprehensive user statistics
   */
  async getUserStatistics(): Promise<UserStatisticsDto> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      pendingUsers,
      blockedUsers,
      suspendedUsers,
      deletedUsers,
      verifiedUsers,
      usersWithProfiles,
      newUsersToday,
      newUsersThisWeek,
      newUsersThisMonth,
      avgProfileCompleteness,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: UserStatus.ACTIVE } }),
      this.prisma.user.count({ where: { status: UserStatus.PENDING } }),
      this.prisma.user.count({ where: { status: UserStatus.BLOCKED } }),
      this.prisma.user.count({ where: { status: UserStatus.SUSPENDED } }),
      this.prisma.user.count({ where: { status: UserStatus.DELETED } }),
      this.prisma.user.count({ where: { emailVerified: true } }),
      this.prisma.user.count({ where: { profile: { isNot: null } } }),
      this.prisma.user.count({ where: { createdAt: { gte: today } } }),
      this.prisma.user.count({ where: { createdAt: { gte: thisWeek } } }),
      this.prisma.user.count({ where: { createdAt: { gte: thisMonth } } }),
      this.calculateAverageProfileCompleteness(),
    ]);

    return {
      totalUsers,
      activeUsers,
      pendingUsers,
      blockedUsers,
      suspendedUsers,
      deletedUsers,
      verifiedUsers,
      usersWithProfiles,
      newUsersToday,
      newUsersThisWeek,
      newUsersThisMonth,
      averageProfileCompleteness: avgProfileCompleteness,
    };
  }

  /**
   * Get user growth statistics over time
   */
  async getUserGrowthStats(days = 30): Promise<UserGrowthStatsDto[]> {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);

    // Get daily registration counts
    const registrations = await this.prisma.user.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _count: {
        id: true,
      },
    });

    // Get daily activation counts (status changes to ACTIVE)
    const activations = await this.prisma.user.groupBy({
      by: ['updatedAt'],
      where: {
        status: UserStatus.ACTIVE,
        updatedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _count: {
        id: true,
      },
    });

    // Process data by day
    const statsMap = new Map<string, UserGrowthStatsDto>();

    // Initialize all days with zero values
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      statsMap.set(dateStr, {
        date: dateStr,
        newRegistrations: 0,
        activations: 0,
        deletions: 0,
        netGrowth: 0,
      });
    }

    // Populate registration data
    registrations.forEach(
      (reg: { createdAt: Date; _count: { id: number } }) => {
        const dateStr = reg.createdAt.toISOString().split('T')[0];
        const stat = statsMap.get(dateStr);
        if (stat) {
          stat.newRegistrations = reg._count.id;
        }
      },
    );

    // Populate activation data
    activations.forEach((act: { updatedAt: Date; _count: { id: number } }) => {
      const dateStr = act.updatedAt.toISOString().split('T')[0];
      const stat = statsMap.get(dateStr);
      if (stat) {
        stat.activations = act._count.id;
      }
    });

    // Calculate net growth
    Array.from(statsMap.values()).forEach((stat: UserGrowthStatsDto) => {
      stat.netGrowth =
        stat.newRegistrations + stat.activations - stat.deletions;
    });

    return Array.from(statsMap.values()).sort(
      (a: UserGrowthStatsDto, b: UserGrowthStatsDto) =>
        a.date.localeCompare(b.date),
    );
  }

  /**
   * Get user demographics
   */
  async getUserDemographics(): Promise<UserDemographicsDto> {
    const now = new Date();
    const currentYear = now.getFullYear();

    // Age groups calculation
    const users = await this.prisma.user.findMany({
      select: {
        dateOfBirth: true,
        gender: true,
        profile: {
          select: {
            location: true,
          },
        },
      },
      where: {
        status: { not: UserStatus.DELETED },
      },
    });

    const ageGroups = {
      '18-24': 0,
      '25-34': 0,
      '35-44': 0,
      '45-54': 0,
      '55-64': 0,
      '65+': 0,
      unknown: 0,
    };

    const genderDistribution: { [key: string]: number } = {};
    const locationCounts: { [key: string]: number } = {};

    users.forEach(
      (user: {
        dateOfBirth: Date;
        gender: string;
        profile: { location: string | null } | null;
      }) => {
        // Age calculation
        const age = currentYear - user.dateOfBirth.getFullYear();
        if (age >= 18 && age <= 24) ageGroups['18-24']++;
        else if (age >= 25 && age <= 34) ageGroups['25-34']++;
        else if (age >= 35 && age <= 44) ageGroups['35-44']++;
        else if (age >= 45 && age <= 54) ageGroups['45-54']++;
        else if (age >= 55 && age <= 64) ageGroups['55-64']++;
        else if (age >= 65) ageGroups['65+']++;

        // Gender distribution
        const gender = user.gender || 'Not specified';
        genderDistribution[gender] = (genderDistribution[gender] || 0) + 1;

        // Location distribution
        if (user.profile?.location) {
          const location = user.profile.location;
          locationCounts[location] = (locationCounts[location] || 0) + 1;
        }
      },
    );

    // Get top 10 locations
    const topLocations = Object.entries(locationCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([location, count]) => ({ location, count }));

    return {
      ageGroups,
      genderDistribution,
      topLocations,
    };
  }

  /**
   * Advanced user search with multiple filters
   */
  async advancedUserSearch(
    searchDto: AdvancedUserSearchDto,
  ): Promise<AdminUserResponseDto[]> {
    const {
      query,
      statuses,
      minAge,
      maxAge,
      gender,
      location,
      emailVerified,
      hasViolations,
      minProfileCompleteness,
      lastActiveAfter,
      lastActiveBefore,
      limit = 50,
      offset = 0,
    } = searchDto;

    const where: Prisma.UserWhereInput = {};

    // Text search
    if (query) {
      where.OR = [
        { nickname: { contains: query, mode: 'insensitive' } },
        { fullName: { contains: query, mode: 'insensitive' } },
        { email: { contains: query, mode: 'insensitive' } },
        { slug: { contains: query, mode: 'insensitive' } },
      ];
    }

    // Status filter
    if (statuses && statuses.length > 0) {
      where.status = { in: statuses };
    }

    // Age filter
    if (minAge || maxAge) {
      const now = new Date();
      const currentYear = now.getFullYear();

      if (maxAge) {
        const minBirthYear = currentYear - maxAge;
        where.dateOfBirth = {
          ...(where.dateOfBirth as Record<string, unknown>),
          gte: new Date(`${minBirthYear}-01-01`),
        };
      }

      if (minAge) {
        const maxBirthYear = currentYear - minAge;
        where.dateOfBirth = {
          ...(where.dateOfBirth as Record<string, unknown>),
          lte: new Date(`${maxBirthYear}-12-31`),
        };
      }
    }

    // Gender filter
    if (gender) {
      where.gender = gender;
    }

    // Email verification filter
    if (emailVerified !== undefined) {
      where.emailVerified = emailVerified;
    }

    // Profile and location filters
    if (
      location ||
      lastActiveAfter ||
      lastActiveBefore ||
      minProfileCompleteness !== undefined
    ) {
      where.profile = {};

      if (location) {
        where.profile.location = { contains: location, mode: 'insensitive' };
      }

      if (lastActiveAfter) {
        where.profile.lastActiveAt = {
          ...(where.profile.lastActiveAt as Record<string, unknown>),
          gte: new Date(lastActiveAfter),
        };
      }

      if (lastActiveBefore) {
        where.profile.lastActiveAt = {
          ...(where.profile.lastActiveAt as Record<string, unknown>),
          lte: new Date(lastActiveBefore),
        };
      }
    }

    const users = await this.prisma.user.findMany({
      where,
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
      include: {
        profile: true,
      },
    });

    let results = users.map(user => this.mapToAdminUserResponse(user));

    // Post-process filters that require calculation
    if (minProfileCompleteness !== undefined) {
      results = results.filter(
        user => user.profileCompleteness >= minProfileCompleteness,
      );
    }

    // TODO: Implement hasViolations filter when moderation data is available
    if (hasViolations !== undefined) {
      // results = results.filter(user => hasViolations ? user.contentViolations > 0 : user.contentViolations === 0);
    }

    return results;
  }

  /**
   * Bulk user actions
   */
  async bulkUserAction(
    bulkActionDto: BulkUserActionDto,
    adminId: string,
  ): Promise<BulkActionResultDto> {
    const { userIds, action, reason, suspensionUntil } = bulkActionDto;
    const results = {
      totalRequested: userIds.length,
      successful: 0,
      failed: 0,
      errors: [] as { userId: string; error: string }[],
      processedAt: new Date(),
    };

    for (const userId of userIds) {
      try {
        await this.processBulkAction(
          userId,
          action,
          reason,
          suspensionUntil,
          adminId,
        );
        results.successful++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          userId,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    this.logger.log(
      `Bulk action ${action} completed: ${results.successful}/${results.totalRequested} successful`,
    );
    return results;
  }

  private async processBulkAction(
    userId: string,
    action: string,
    reason?: string,
    suspensionUntil?: string,
    adminId?: string,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error('User not found');
    }

    const updateData: Prisma.UserUpdateInput = { updatedAt: new Date() };

    switch (action) {
      case 'block':
        updateData.status = UserStatus.BLOCKED;
        updateData.isActive = false;
        updateData.isBlocked = true;
        break;
      case 'unblock':
        updateData.status = UserStatus.ACTIVE;
        updateData.isActive = true;
        updateData.isBlocked = false;
        break;
      case 'suspend':
        updateData.status = UserStatus.SUSPENDED;
        updateData.isActive = false;
        if (suspensionUntil) {
          // TODO: Add suspensionUntil field to user model
        }
        break;
      case 'activate':
        updateData.status = UserStatus.ACTIVE;
        updateData.isActive = true;
        updateData.isBlocked = false;
        break;
      case 'delete':
        updateData.status = UserStatus.DELETED;
        updateData.isActive = false;
        break;
      case 'verify_email':
        updateData.emailVerified = true;
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    this.logger.log(
      `Bulk action ${action} applied to user ${userId} by admin ${adminId}`,
    );
  }

  private async calculateAverageProfileCompleteness(): Promise<number> {
    const usersWithProfiles = await this.prisma.user.findMany({
      where: { profile: { isNot: null } },
      include: { profile: true },
    });

    if (usersWithProfiles.length === 0) return 0;

    const totalCompleteness = usersWithProfiles.reduce((sum, user) => {
      const fields = ['bio', 'location'];
      const completedFields = fields.filter(field => {
        const value = user.profile![field as keyof PrismaProfile];
        return value !== null && value !== '';
      });
      return sum + (completedFields.length / fields.length) * 100;
    }, 0);

    return Math.round(totalCompleteness / usersWithProfiles.length);
  }

  async updateEmailVerified(
    userId: string,
    emailVerified: boolean,
  ): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { emailVerified },
    });

    this.logger.log(
      `Email verification status updated to ${emailVerified} for user ${userId}`,
    );
  }

  private async generateSlug(nickname: string): Promise<string> {
    // Generate slug from nickname: replace non-alphanumeric with hyphens, lowercase
    const baseSlug = nickname
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens

    let slug = baseSlug;
    let counter = 1;

    // Ensure uniqueness
    while (await this.prisma.user.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    return slug;
  }
}
