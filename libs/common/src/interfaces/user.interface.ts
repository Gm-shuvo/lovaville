import { Profile } from '../dto/user/profile/profile.dto';
import { UserRole } from '../enums/user-role.enum';
import { UserStatus } from '../enums/user-status.enum';

export interface IUser {
  id: string;
  email: string;
  password?: string;
  fullName: string;
  nickname: string;
  dateOfBirth: Date;
  slug: string;
  phoneNumber: string;
  gender: string;
  pronouns: string;
  roles: UserRole[];
  status: UserStatus;
  isActive: boolean;
  isBlocked: boolean;
  emailVerified: boolean;
  phoneNumberVerified: boolean;
  identityVerified: boolean;
  identityVerifiedAt?: Date | null;
  identityVerificationMethod?: string | null;
  createdAt: Date;
  updatedAt: Date;
  profile?: Profile | undefined;
}
