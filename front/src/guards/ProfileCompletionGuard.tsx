'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

import Loading from '@/components/ui/Loading';
import { useProfileCompletionStatus } from '@/hooks/api/useProfileApi';
import { useAuth } from '@/hooks/useAuth';
import { LogCategory, logger } from '@/lib/logger';
interface ProfileCompletionGuardProps {
  children: React.ReactNode;
}

/**
 * ProfileCompletionGuard
 *
 * Ensures users have created a profile before accessing protected routes.
 *
 * Behavior:
 * - Redirects to /profile-setup if profile does not exist when accessing protected routes
 * - Redirects to home (/) if user is on /profile-setup but profile already exists
 * - Shows loading screen during redirects to prevent flash of content
 *
 * Excludes specific routes that shouldn't require profile existence checks:
 * - /profile-setup (the setup page itself, unless profile already exists)
 * - /login, /register (auth pages)
 * - /unauthorized (error page)
 */
export function ProfileCompletionGuard({ children }: ProfileCompletionGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isInitialized, userStatus, isPending } = useAuth();

  const excludedRoutes = [
    '/profile-setup',
    '/login',
    '/register',
    '/unauthorized',
    '/auth',
    '/pending-approval',
  ];

  const isExcludedRoute = excludedRoutes.some(route => pathname.startsWith(route));

  const { hasProfile, isLoading } = useProfileCompletionStatus({
    enabled: !isExcludedRoute
  });

  logger.debug(LogCategory.COMPONENT, 'ProfileCompletionGuard - State', {
    isAuthenticated,
    isInitialized,
    hasProfile,
    isLoading,
    isExcludedRoute,
    pathname,
    userStatus,
    isPending,
  });

  useEffect(() => {
    // Skip if not authenticated, not initialized, or loading
    if (!isAuthenticated || !isInitialized || isLoading) {
      logger.debug(LogCategory.COMPONENT, 'ProfileCompletionGuard - Skipping', {
        isAuthenticated,
        isInitialized,
        isLoading,
      });
      return;
    }

    if (isPending && hasProfile && !pathname.startsWith('/pending-approval')) {
      logger.debug(LogCategory.COMPONENT, 'ProfileCompletionGuard - Redirecting pending user to approval page', {
        userStatus,
        hasProfile,
      });
      router.replace('/pending-approval');
      return;
    }

    if (pathname.startsWith('/profile-setup') && hasProfile) {
      logger.debug(LogCategory.COMPONENT, 'ProfileCompletionGuard - Redirecting away from profile setup (profile already exists)', {
        hasProfile,
        pathname,
      });
      router.replace('/');
      return;
    }

    // Skip other excluded routes
    if (isExcludedRoute) {
      return;
    }

    if (!hasProfile) {
      logger.debug(LogCategory.COMPONENT, 'ProfileCompletionGuard - Redirecting to profile setup', {
        hasProfile,
      });
      router.replace('/profile-setup');
    }
  }, [
    isAuthenticated,
    isInitialized,
    hasProfile,
    isLoading,
    isExcludedRoute,
    router,
    pathname,
    isPending,
    userStatus,
  ]);

    // Show loading while checking profile status
  const shouldShowLoading = !isInitialized || (isAuthenticated && !isExcludedRoute && isLoading);
  const isOnProfileSetupWithExistingProfile = pathname.startsWith('/profile-setup') && hasProfile;

  if (shouldShowLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loading size="lg" variant="spinner" />
          <p className="text-muted-foreground">Checking profile status...</p>
        </div>
      </div>
    );
  }

  // If user is on profile-setup but profile already exists, show loading while redirecting
  if (isOnProfileSetupWithExistingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loading size="lg" variant="spinner" />
          <p className="text-muted-foreground">Profile already exists. Redirecting to home...</p>
        </div>
      </div>
    );
  }

  // If authenticated but profile is missing, show loading while redirecting
  if (
    isAuthenticated &&
    !isExcludedRoute &&
    !isLoading &&
    !hasProfile
  ) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loading size="lg" variant="spinner" />
          <p className="text-muted-foreground">Setting up your profile...</p>
        </div>
      </div>
    );
  }

  // Render children if profile exists or on excluded routes
  return <>{children}</>;
}

export default ProfileCompletionGuard;
