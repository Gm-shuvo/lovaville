import { UserRole } from '../../enums/user-role.enum';
import { UserStatus } from '../../enums/user-status.enum';
import { IUser } from '../../interfaces/user.interface';
import { ProfileResponseDto } from './profile/profile.dto';

export class UserResponseDto {
  id!: string;
  email?: string;
  fullName?: string; // CONFIDENTIAL - Only visible to owner and admins
  nickname!: string; // PUBLIC - Always visible
  dateOfBirth?: Date; // CONFIDENTIAL - Only visible to owner and admins
  age?: number; // Calculated age - visible based on profile.showAge setting
  slug!: string;
  phoneNumber?: string; // Only visible to owner and admins
  gender?: string;
  pronouns?: string;
  roles!: UserRole[];
  status!: UserStatus;
  isActive!: boolean;
  isBlocked!: boolean;
  emailVerified!: boolean;
  phoneNumberVerified!: boolean;
  identityVerified!: boolean;
  identityVerifiedAt?: Date;
  identityVerificationMethod?: string;
  createdAt!: Date;
  updatedAt!: Date;
  profile?: ProfileResponseDto;

  static fromUser(user: IUser & { age?: number }): UserResponseDto {
    return {
      id: user.id,
      email: user.email || undefined,
      fullName: user.fullName || undefined,
      nickname: user.nickname,
      dateOfBirth: user.dateOfBirth,
      age: user.age,
      slug: user.slug,
      phoneNumber: user.phoneNumber || undefined,
      gender: user.gender || undefined,
      pronouns: user.pronouns || undefined,
      roles: user.roles,
      status: user.status,
      isActive: user.isActive,
      isBlocked: user.isBlocked,
      emailVerified: user.emailVerified,
      phoneNumberVerified: user.phoneNumberVerified,
      identityVerified: user.identityVerified,
      identityVerifiedAt: user.identityVerifiedAt ?? undefined,
      identityVerificationMethod: user.identityVerificationMethod ?? undefined,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      profile: user.profile
        ? ProfileResponseDto.fromProfile(user.profile)
        : undefined,
    };
  }
}
