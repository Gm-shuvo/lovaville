import {
  IUser,
  UserRole as SharedUserRole,
  UserStatus as SharedUserStatus,
} from '@app/common';
import {
  BioApprovalStatus,
  Profile as CommonProfile,
  GenderIdentity,
  LibidoLevel,
  LookingFor,
  MessagePermission,
  RelationshipStatus,
  SexualOrientation,
} from '@app/common/dto/user/profile/profile.dto';
import {
  Profile as PrismaProfile,
  User as PrismaUser,
  UserRole as PrismaUserRole,
  UserStatus as PrismaUserStatus,
} from '../generated/prisma';

export class UserMapper {
  /**
   * Calculate age from date of birth
   */
  static calculateAge(dateOfBirth: Date): number {
    const today = new Date();
    let age = today.getFullYear() - dateOfBirth.getFullYear();
    const monthDiff = today.getMonth() - dateOfBirth.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())
    ) {
      age--;
    }

    return age;
  }

  static toIUser(
    prismaUser: PrismaUser & { profile?: PrismaProfile | null; age?: number },
  ): IUser & { age?: number } {
    return {
      id: prismaUser.id,
      email: prismaUser.email,
      fullName: prismaUser.fullName,
      nickname: prismaUser.nickname,
      slug: prismaUser.slug,
      dateOfBirth: prismaUser.dateOfBirth,
      age: prismaUser.age,
      phoneNumber: prismaUser.phoneNumber ?? '',
      gender: prismaUser.gender ?? '',
      pronouns: prismaUser.pronouns ?? '',
      roles: prismaUser.roles.map(role => this.mapPrismaRoleToShared(role)),
      status: this.mapPrismaStatusToShared(prismaUser.status),
      isActive: prismaUser.isActive,
      isBlocked: prismaUser.isBlocked,
      emailVerified: prismaUser.emailVerified,
      phoneNumberVerified: prismaUser.phoneNumberVerified,
      identityVerified: prismaUser.identityVerified,
      identityVerifiedAt: prismaUser.identityVerifiedAt ?? undefined,
      identityVerificationMethod: prismaUser.identityVerificationMethod ?? undefined,
      createdAt: prismaUser.createdAt,
      updatedAt: prismaUser.updatedAt,
      profile: prismaUser.profile
        ? this.mapPrismaProfileToCommon(prismaUser.profile)
        : undefined,
    };
  }

  private static mapPrismaProfileToCommon(
    prismaProfile: PrismaProfile,
  ): CommonProfile {
    return {
      id: prismaProfile.id,
      userId: prismaProfile.userId,
      profilePictureUrl: prismaProfile.profilePictureUrl,
      coverPictureUrl: prismaProfile.coverPictureUrl,
      bio: prismaProfile.bio,
      location: prismaProfile.location,
      showLocation: prismaProfile.showLocation,
      showAge: prismaProfile.showAge,
      searchable: prismaProfile.searchable,
      showOnlineStatus: prismaProfile.showOnlineStatus,
      allowMessagesFrom: prismaProfile.allowMessagesFrom as MessagePermission[],
      lastActiveAt: prismaProfile.lastActiveAt,
      createdAt: prismaProfile.createdAt,
      updatedAt: prismaProfile.updatedAt,
      profileViews: prismaProfile.profileViews,
      // Identity fields
      genderIdentity: prismaProfile.genderIdentity as GenderIdentity | null,
      sexualOrientation:
        prismaProfile.sexualOrientation as SexualOrientation | null,
      relationshipStatus:
        prismaProfile.relationshipStatus as RelationshipStatus | null,
      lookingFor: prismaProfile.lookingFor as LookingFor[],
      libidoLevel: prismaProfile.libidoLevel as LibidoLevel | null,
      // Privacy settings for identity fields
      showGenderIdentity: prismaProfile.showGenderIdentity,
      showSexualOrientation: prismaProfile.showSexualOrientation,
      showRelationshipStatus: prismaProfile.showRelationshipStatus,
      showLookingFor: prismaProfile.showLookingFor,
      showLibidoLevel: prismaProfile.showLibidoLevel,
      // Bio approval system
      pendingBio: prismaProfile.pendingBio,
      bioApprovalStatus: prismaProfile.bioApprovalStatus as BioApprovalStatus,
    };
  }

  static mapSharedRolesToPrisma(
    sharedRoles: SharedUserRole[],
  ): PrismaUserRole[] {
    if (sharedRoles.length === 0) {
      return [PrismaUserRole.USER];
    }
    return sharedRoles.map(role => this.mapSharedRoleToPrisma(role));
  }

  private static mapPrismaRoleToShared(
    prismaRole: PrismaUserRole,
  ): SharedUserRole {
    switch (prismaRole) {
      case PrismaUserRole.ADMIN:
        return SharedUserRole.ADMIN;
      case PrismaUserRole.USER:
        return SharedUserRole.USER;
      case PrismaUserRole.MODERATOR:
        return SharedUserRole.MODERATOR;
      default:
        return SharedUserRole.USER;
    }
  }

  private static mapSharedRoleToPrisma(
    sharedRole: SharedUserRole,
  ): PrismaUserRole {
    switch (sharedRole) {
      case SharedUserRole.ADMIN:
        return PrismaUserRole.ADMIN;
      case SharedUserRole.USER:
        return PrismaUserRole.USER;
      case SharedUserRole.MODERATOR:
        return PrismaUserRole.MODERATOR;
      default:
        return PrismaUserRole.USER;
    }
  }

  private static mapPrismaStatusToShared(
    prismaStatus: PrismaUserStatus,
  ): SharedUserStatus {
    switch (prismaStatus) {
      case PrismaUserStatus.ACTIVE:
        return SharedUserStatus.ACTIVE;
      case PrismaUserStatus.INACTIVE:
        return SharedUserStatus.INACTIVE;
      case PrismaUserStatus.BLOCKED:
        return SharedUserStatus.BLOCKED;
      case PrismaUserStatus.PENDING:
        return SharedUserStatus.PENDING;
      case PrismaUserStatus.DELETED:
        return SharedUserStatus.DELETED;
      case PrismaUserStatus.SUSPENDED:
        return SharedUserStatus.SUSPENDED;
      default:
        return SharedUserStatus.PENDING;
    }
  }

  static mapSharedStatusToPrisma(
    sharedStatus: SharedUserStatus,
  ): PrismaUserStatus {
    switch (sharedStatus) {
      case SharedUserStatus.ACTIVE:
        return PrismaUserStatus.ACTIVE;
      case SharedUserStatus.INACTIVE:
        return PrismaUserStatus.INACTIVE;
      case SharedUserStatus.BLOCKED:
        return PrismaUserStatus.BLOCKED;
      case SharedUserStatus.PENDING:
        return PrismaUserStatus.PENDING;
      case SharedUserStatus.DELETED:
        return PrismaUserStatus.DELETED;
      case SharedUserStatus.SUSPENDED:
        return PrismaUserStatus.SUSPENDED;
      default:
        return PrismaUserStatus.PENDING;
    }
  }
}
