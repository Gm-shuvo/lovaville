import { httpGet } from '@/lib/api';
import { profileUtils } from '@/lib/profile-utils';
import type { ProfileResponseDto, UserResponseDto } from '@app/common/client';
import { UserStatus } from '@app/common/enums/user-status.enum';
import { PROFILE_ROUTES } from '@app/microservices';
import { LogCategory, logger } from './logger';

export interface AuthFlowResult {
  redirectTo: string;
  reason: string;
}

/**
 * Centralized authentication flow logic
 */
export const authFlowUtils = {
  /**
   * Determine where to redirect user after successful login based on their status and profile existence
   */
  async determinePostLoginRedirect(
    user: UserResponseDto,
    fallbackRedirect: string = '/'
  ): Promise<AuthFlowResult> {
    // Never use status-dependent pages as fallback - they depend on the CURRENT user's state
    const statusPages = ['/profile-setup', '/pending-approval', '/account-blocked', '/verify-email'];
    if (statusPages.some(p => fallbackRedirect.startsWith(p))) {
      fallbackRedirect = '/';
    }
    // Check user status first
    if (user.status === UserStatus.BLOCKED ||
        user.status === UserStatus.SUSPENDED ||
        user.status === UserStatus.DELETED) {
      return {
        redirectTo: '/account-blocked',
        reason: 'User account is blocked or suspended'
      };
    }

    // Check profile existence
    let profile: ProfileResponseDto | null = null;
    let hasProfile = false;

    try {
      profile = await httpGet<ProfileResponseDto>(PROFILE_ROUTES.getMyProfile);
      console.log('Fetched profile:', profile);
      hasProfile = !!profile;
      logger.info(LogCategory.AUTH, 'Profile check completed', {
        hasProfile,
        bio: profile?.bio?.substring(0, 20),
        location: profile?.location,
        userId: user.id,
      });
    } catch (error) {
      // Profile doesn't exist or other error
      logger.error(LogCategory.API, 'Profile fetch failed', {
        error: error instanceof Error ? error.message : error,
        userId: user.id,
      });
      hasProfile = false;
    }

    // Handle based on user status and profile existence
    if (user.status === UserStatus.PENDING) {
      if (hasProfile) {
        return {
          redirectTo: '/pending-approval',
          reason: 'User is pending admin approval with existing profile'
        };
      } else {
        return {
          redirectTo: '/profile-setup',
          reason: 'User is pending without profile'
        };
      }
    }

    if (user.status === UserStatus.ACTIVE) {
      if (hasProfile) {
        return {
          redirectTo: fallbackRedirect,
          reason: 'User is active with existing profile'
        };
      } else {
        return {
          redirectTo: '/profile-setup',
          reason: 'User is active but profile does not exist'
        };
      }
    }

    // Default fallback for unknown statuses
    return {
      redirectTo: '/profile-setup',
      reason: `Unknown user status: ${user.status}`
    };
  },

  /**
   * Get user-friendly status message
   */
  getStatusMessage(status: UserStatus): string {
    switch (status) {
      case UserStatus.ACTIVE:
        return 'Your account is active and ready to use.';
      case UserStatus.PENDING:
        return 'Your account is pending admin approval.';
      case UserStatus.BLOCKED:
        return 'Your account has been blocked. Please contact support.';
      case UserStatus.SUSPENDED:
        return 'Your account has been suspended. Please contact support.';
      case UserStatus.DELETED:
        return 'Your account has been deleted. Please contact support.';
      default:
        return 'Unknown account status. Please contact support.';
    }
  },

  /**
   * Check if user can access main application
   */
  canAccessMainApp(user: UserResponseDto, profile: ProfileResponseDto | null): boolean {
    return (
      user.status === UserStatus.ACTIVE &&
      profileUtils.isProfileComplete(profile)
    );
  },

  /**
   * Check if user should be on pending approval page
   */
  shouldBeOnPendingApproval(user: UserResponseDto, profile: ProfileResponseDto | null): boolean {
    return (
      user.status === UserStatus.PENDING &&
      profileUtils.isProfileComplete(profile)
    );
  },

  /**
   * Check if user should be on profile setup page
   */
  shouldBeOnProfileSetup(user: UserResponseDto, profile: ProfileResponseDto | null): boolean {
    return !profileUtils.isProfileComplete(profile);
  },
};

export default authFlowUtils;
