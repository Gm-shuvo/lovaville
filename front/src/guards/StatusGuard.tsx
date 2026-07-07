'use client';

import Loading from '@/components/ui/Loading';
import { useAuth } from '@/hooks/useAuth';
import { LogCategory, logger } from '@/lib/logger';
import { UserStatus } from '@app/common/enums/user-status.enum';
import { useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import ProfileCompletionGuard from './ProfileCompletionGuard';
import { useProfileCompletionStatus } from '@/hooks/api/useProfileApi';

interface StatusGuardProps {
  children: ReactNode;
  allowedStatuses?: UserStatus[];
  redirectOnPending?: string;
  redirectOnBlocked?: string;
  loadingComponent?: ReactNode;
}

/**
 * StatusGuard - Component for status-based access control
 *
 * This guard checks user status and redirects appropriately:
 * - PENDING users → /pending-approval
 * - BLOCKED/SUSPENDED/DELETED users → /account-blocked
 * - ACTIVE users → allowed to proceed
 */
export default function StatusGuard({
  children,
  allowedStatuses = [UserStatus.ACTIVE],
  redirectOnPending = '/pending-approval',
  redirectOnBlocked = '/account-blocked',
  loadingComponent,
}: StatusGuardProps) {
  const router = useRouter();
  const {
    user,
    isAuthenticated,
    isInitialized,
    userStatus,
    isPending,
    isBlocked,
  } = useAuth();

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
  const isProfileSetupRoute = currentPath === '/profile-setup';

  const { hasProfile, isProfileComplete } = useProfileCompletionStatus({
    enabled: isPending && !isProfileSetupRoute
  });

  useEffect(() => {
    if (!isInitialized || !isAuthenticated || !user) {
      return;
    }

    if (currentPath === redirectOnPending || currentPath === redirectOnBlocked) {
      return;
    }

    if (userStatus && !allowedStatuses.includes(userStatus)) {
      logger.info(LogCategory.AUTH, 'StatusGuard: User status not allowed', {
        userStatus,
        allowedStatuses,
        userId: user.id,
      });

      if (isPending) {
        if (!hasProfile || !isProfileComplete) {
          logger.info(LogCategory.AUTH, 'StatusGuard: Pending user with incomplete profile, redirecting to profile-setup', {
            from: currentPath,
            to: '/profile-setup',
            hasProfile,
            isProfileComplete,
          });
          router.replace('/profile-setup');
          return;
        }

        logger.info(LogCategory.AUTH, 'StatusGuard: Redirecting pending user with complete profile', {
          from: currentPath,
          to: redirectOnPending,
        });
        router.replace(redirectOnPending);
        return;
      }

      if (isBlocked) {
        logger.info(LogCategory.AUTH, 'StatusGuard: Redirecting blocked user', {
          from: currentPath,
          to: redirectOnBlocked,
        });
        router.replace(redirectOnBlocked);
        return;
      }

      // For other statuses, redirect to pending by default
      logger.info(LogCategory.AUTH, 'StatusGuard: Redirecting user with unknown status', {
        userStatus,
        from: currentPath,
        to: redirectOnPending,
      });
      router.replace(redirectOnPending);
    }
  }, [
    isInitialized,
    isAuthenticated,
    user,
    userStatus,
    allowedStatuses,
    isPending,
    isBlocked,
    hasProfile,
    isProfileComplete,
    redirectOnPending,
    redirectOnBlocked,
    router,
    currentPath,
  ]);

  // Show loading only if not authenticated or store not initialized
  // Skip loading for React Query refetches to prevent flicker
  if (!isInitialized || !isAuthenticated) {
    return loadingComponent || (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20">
        <div className="p-4 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl shadow-lg shadow-purple-500/30">
          <Loading size="lg" variant="spinner" description="Checking account status..." />
        </div>
      </div>
    );
  }

  // User data cached by React Query - render even during background refetch (isLoading)

  // Show loading while redirecting
  if (userStatus && !allowedStatuses.includes(userStatus)) {
    const redirectMessage = isPending
      ? 'Redirecting to approval page...'
      : isBlocked
      ? 'Account restricted. Redirecting...'
      : 'Checking account status...';

    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20">
        <div className="p-4 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl shadow-lg shadow-purple-500/30">
          <Loading size="lg" variant="spinner" description={redirectMessage} />
        </div>
      </div>
    );
  }

  // Status is allowed, render children
  logger.debug(LogCategory.AUTH, 'StatusGuard: Access granted', {
    userStatus,
    allowedStatuses,
    userId: user?.id,
  });

  return <>{children}</>;
}

// Convenience components for common status patterns

/**
 * Only allow ACTIVE users
 */
export function RequireActiveStatus({ children }: { children: ReactNode }) {
  return (
    <StatusGuard allowedStatuses={[UserStatus.ACTIVE]}>
      {children}
    </StatusGuard>
  );
}

/**
 * Allow PENDING users (for profile setup, etc.)
 */
export function AllowPendingStatus({ children }: { children: ReactNode }) {
  return (
    <StatusGuard allowedStatuses={[UserStatus.ACTIVE, UserStatus.PENDING]}>
      {children}
    </StatusGuard>
  );
}

/**
 * Only allow PENDING users (for waiting page)
 */
export function RequirePendingStatus({ children }: { children: ReactNode }) {
  return (
    <StatusGuard allowedStatuses={[UserStatus.PENDING]} redirectOnPending="/">
      {children}
    </StatusGuard>
  );
}

/**
 * Only allow PENDING users with completed profiles (for pending approval page)
 */
export function RequirePendingWithCompleteProfile({ children }: { children: ReactNode }) {
  return (
    <RequirePendingStatus>
      <ProfileCompletionGuard>
        {children}
      </ProfileCompletionGuard>
    </RequirePendingStatus>
  );
}
