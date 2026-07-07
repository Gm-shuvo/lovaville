import {
  CreateNotificationDto,
  MicroserviceClient,
  NotificationType,
} from '@app/common';
import { MICROSERVICE_TOKENS, NOTIFICATION_PATTERNS } from '@app/microservices';
import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { UserRole, UserStatus } from '../generated/prisma';
import { PrismaService } from '../database/prisma.service';
import {
  CreateProfileDto,
  ProfileResponseDto,
  UpdateProfileDto,
} from './dto/profile.dto';

@Injectable()
export class ProfileService {
  private readonly logger = new Logger(ProfileService.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(MICROSERVICE_TOKENS.NOTIFICATION_SERVICE)
    private readonly notificationService: ClientProxy,
  ) {}

  async createProfile(
    createProfileDto: CreateProfileDto,
    userId: string,
  ): Promise<ProfileResponseDto> {
    this.logger.log(`Creating profile for user: ${userId}`);

    // Check if profile already exists
    const existingProfile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (existingProfile) {
      throw new ConflictException('Profile already exists for this user');
    }

    // Create the profile and automatically approve the user
    const profile = await this.prisma.profile.create({
      data: {
        userId,
        ...createProfileDto,
      },
    });

    // TODO: Restore manual approval flow when needed
    await this.prisma.user.update({
      where: { id: userId },
      data: { status: UserStatus.ACTIVE },
    });

    this.logger.log(`Profile created successfully for user: ${userId} - Auto-activated`);
    return ProfileResponseDto.fromProfile(profile);
  }

  async getProfileByUserId(userId: string): Promise<ProfileResponseDto> {
    this.logger.log(`Getting profile for user: ${userId}`);

    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return ProfileResponseDto.fromProfile(profile);
  }

  async updateProfile(
    userId: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    this.logger.log(`Updating profile for user: ${userId}`);

    const existingProfile = await this.prisma.profile.findUnique({
      where: { userId },
      include: { user: true },
    });

    if (!existingProfile) {
      throw new NotFoundException('Profile not found');
    }

    const updateData = { ...updateProfileDto };
    let bioUpdated = false;

    if (updateProfileDto.bio !== undefined) {
      updateData.pendingBio = updateProfileDto.bio;
      updateData.bioApprovalStatus = 'PENDING';
      delete updateData.bio;
      bioUpdated = true;
    }

    const profile = await this.prisma.profile.update({
      where: { userId },
      data: updateData,
    });

    if (bioUpdated) {
      await this.notifyAdminsOfPendingBio(
        userId,
        existingProfile.user.nickname,
      );
    }

    this.logger.log(`Profile updated successfully for user: ${userId}`);
    return ProfileResponseDto.fromProfile(profile);
  }

  async deleteProfile(userId: string): Promise<void> {
    this.logger.log(`Deleting profile for user: ${userId}`);

    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    await this.prisma.profile.delete({
      where: { userId },
    });

    this.logger.log(`Profile deleted successfully for user: ${userId}`);
  }

  async approveBio(userId: string): Promise<ProfileResponseDto> {
    this.logger.log(`Approving bio for user: ${userId}`);

    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    if (!profile.pendingBio) {
      throw new NotFoundException('No pending bio to approve');
    }

    const updatedProfile = await this.prisma.profile.update({
      where: { userId },
      data: {
        bio: profile.pendingBio,
        pendingBio: null,
        bioApprovalStatus: 'APPROVED',
      },
    });

    await this.notifyUserBioApproved(userId);

    this.logger.log(`Bio approved successfully for user: ${userId}`);
    return ProfileResponseDto.fromProfile(updatedProfile);
  }

  async rejectBio(userId: string): Promise<ProfileResponseDto> {
    this.logger.log(`Rejecting bio for user: ${userId}`);

    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    if (!profile.pendingBio) {
      throw new NotFoundException('No pending bio to reject');
    }

    const updatedProfile = await this.prisma.profile.update({
      where: { userId },
      data: {
        pendingBio: null,
        bioApprovalStatus: 'REJECTED',
      },
    });

    await this.notifyUserBioRejected(userId);

    this.logger.log(`Bio rejected successfully for user: ${userId}`);
    return ProfileResponseDto.fromProfile(updatedProfile);
  }

  async getPendingBioApprovals() {
    this.logger.log('Getting all pending bio approvals');

    const profiles = await this.prisma.profile.findMany({
      where: {
        bioApprovalStatus: 'PENDING',
        pendingBio: {
          not: null,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            fullName: true,
          },
        },
      },
    });

    return profiles.map(profile => ({
      userId: profile.userId,
      nickname: profile.user.nickname,
      fullName: profile.user.fullName,
      currentBio: profile.bio ?? undefined,
      pendingBio: profile.pendingBio!,
      profilePictureUrl: profile.profilePictureUrl ?? undefined,
      createdAt: profile.updatedAt,
    }));
  }

  private async notifyAdminsOfPendingBio(
    userId: string,
    nickname: string,
  ): Promise<void> {
    try {
      const admins = await this.prisma.user.findMany({
        where: {
          roles: {
            hasSome: [UserRole.ADMIN, UserRole.MODERATOR],
          },
        },
        select: { id: true },
      });

      const notifications = admins.map(admin => ({
        userId: admin.id,
        type: NotificationType.BIO_PENDING_APPROVAL,
        title: 'Nouvelle bio à valider',
        message: `${nickname} a soumis une nouvelle bio à valider`,
        sourceUserId: userId,
        sourceType: 'bio',
        sourceId: userId,
      }));

      for (const notification of notifications) {
        await this.microserviceClient.sendSafe(
          this.notificationService,
          NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
          notification,
          { operation: 'notify admin of pending bio' },
        );
      }
    } catch (error) {
      this.logger.error(`Failed to notify admins of pending bio: ${error}`);
    }
  }

  private async notifyUserBioApproved(userId: string): Promise<void> {
    try {
      const notification: CreateNotificationDto = {
        userId,
        type: NotificationType.BIO_APPROVED,
        title: 'Bio approuvée',
        message:
          'Votre bio a été approuvée et est maintenant visible sur votre profil',
        sourceType: 'bio',
        sourceId: userId,
      };

      await this.microserviceClient.sendSafe(
        this.notificationService,
        NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
        notification,
        { operation: 'notify user bio approved' },
      );
    } catch (error) {
      this.logger.error(`Failed to notify user of bio approval: ${error}`);
    }
  }

  private async notifyUserBioRejected(userId: string): Promise<void> {
    try {
      const notification: CreateNotificationDto = {
        userId,
        type: NotificationType.BIO_REJECTED,
        title: 'Bio rejetée',
        message:
          'Votre bio a été rejetée. Veuillez la modifier et la soumettre à nouveau',
        sourceType: 'bio',
        sourceId: userId,
      };

      await this.microserviceClient.sendSafe(
        this.notificationService,
        NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
        notification,
        { operation: 'notify user bio rejected' },
      );
    } catch (error) {
      this.logger.error(`Failed to notify user of bio rejection: ${error}`);
    }
  }
}
