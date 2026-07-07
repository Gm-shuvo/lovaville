'use client';

import { useCurrentUser } from '@/hooks/api/useAuthApi';
import { UserStatus } from '@app/common/enums/user-status.enum';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Hook for handling user status-based routing and access control
 *
 * This hook checks the current user's status and redirects them to appropriate pages:
 * - PENDING: Redirect to pending approval page
 * - BLOCKED/SUSPENDED/DELETED: Redirect to blocked page
 * - ACTIVE: Allow normal access
 */
export function useUserStatus() {
  const { data: user, isLoading, error } = useCurrentUser();
  const router = useRouter();

  useEffect(() => {
    // Don't redirect while loading or if there's no user data
    if (isLoading || !user) {
      return;
    }

    const currentPath = window.location.pathname;

    // Skip status checks for public pages
    const publicPages = [
      '/login',
      '/register',
      '/pending-approval',
      '/account-blocked',
      '/unauthorized'
    ];

    if (publicPages.some(page => currentPath.startsWith(page))) {
      return;
    }

    // Handle different user statuses
    switch (user.status) {
      case UserStatus.PENDING:
        if (currentPath !== '/pending-approval') {
          router.replace('/pending-approval');
        }
        break;

      case UserStatus.BLOCKED:
      case UserStatus.SUSPENDED:
      case UserStatus.DELETED:
        if (currentPath !== '/account-blocked') {
          router.replace('/account-blocked');
        }
        break;

      case UserStatus.ACTIVE:
        // User is active, allow normal access
        // If they're on pending/blocked pages, redirect to home
        if (currentPath === '/pending-approval' || currentPath === '/account-blocked') {
          router.replace('/');
        }
        break;

      case UserStatus.INACTIVE:
        // Handle inactive users (optional - could be treated like pending)
        break;

      default:
        // Unknown status, redirect to pending
        if (currentPath !== '/pending-approval') {
          router.replace('/pending-approval');
        }
        break;
    }
  }, [user, isLoading, router]);

  return {
    user,
    isLoading,
    error,
    status: user?.status,
    isPending: user?.status === UserStatus.PENDING,
    isActive: user?.status === UserStatus.ACTIVE,
    isBlocked: user?.status === UserStatus.BLOCKED || user?.status === UserStatus.SUSPENDED || user?.status === UserStatus.DELETED,
    canAccessPlatform: user?.status === UserStatus.ACTIVE,
  };
}

export default useUserStatus;
