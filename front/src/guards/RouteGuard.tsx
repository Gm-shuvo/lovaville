'use client';

import Loading from '@/components/ui/Loading';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { LogCategory, logger } from '@/lib/logger';
import { UserRole } from '@app/common/enums/user-role.enum';
import { AlertTriangle, Lock, Shield, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';

interface RouteGuardProps {
  children: ReactNode;
  requireAuth?: boolean;
  requiredRoles?: UserRole[];
  requireAllRoles?: boolean; // true = must have ALL roles, false = must have ANY role
  fallbackUrl?: string;
  loadingComponent?: ReactNode;
  unauthorizedComponent?: ReactNode;
}

/**
 * RouteGuard - Comprehensive route protection component
 *
 * Features:
 * - Authentication checking
 * - Role-based access control
 * - Flexible role requirements (any or all)
 * - Custom fallback components
 * - Loading states
 * - Automatic redirects
 *
 * @example
 * // Require authentication only
 * <RouteGuard requireAuth>
 *   <Dashboard />
 * </RouteGuard>
 *
 * // Require specific role
 * <RouteGuard requireAuth requiredRoles={[UserRole.ADMIN]}>
 *   <AdminPanel />
 * </RouteGuard>
 *
 * // Require any of multiple roles
 * <RouteGuard requireAuth requiredRoles={[UserRole.ADMIN, UserRole.MODERATOR]}>
 *   <ModerationPanel />
 * </RouteGuard>
 *
 * // Require all specified roles
 * <RouteGuard requireAuth requiredRoles={[UserRole.ADMIN, UserRole.MODERATOR]} requireAllRoles>
 *   <SuperAdminPanel />
 * </RouteGuard>
 */
export default function RouteGuard({
  children,
  requireAuth = true,
  requiredRoles = [],
  requireAllRoles = false,
  fallbackUrl,
  loadingComponent,
  unauthorizedComponent,
}: RouteGuardProps) {
  const router = useRouter();
  const {
    isAuthenticated,
    isInitialized,
    isLoading,
    userRoles,
    // hasRole,
    hasAnyRole,
    hasAllRoles,
    getUserDisplayName,
  } = useAuth();

  // Log route guard check
  useEffect(() => {
    logger.debug(LogCategory.AUTH, 'RouteGuard: Checking access', {
      requireAuth,
      requiredRoles,
      requireAllRoles,
      isAuthenticated,
      isInitialized,
      userRoles,
    });
  }, [requireAuth, requiredRoles, requireAllRoles, isAuthenticated, isInitialized, userRoles]);

  // Handle redirect to login when not authenticated
  useEffect(() => {
    // Only redirect if auth is required, initialized, and user is not authenticated
    if (requireAuth && isInitialized && !isAuthenticated && !isLoading) {
      logger.info(LogCategory.AUTH, 'RouteGuard: User not authenticated, redirecting to login');

      // const redirectUrl = fallbackUrl || authUtils.route.getRedirectUrl();
      const currentPath = typeof window !== 'undefined'
        ? window.location.pathname + window.location.search
        : '/';

      const loginUrl = `/login?redirect=${encodeURIComponent(currentPath)}`;

      logger.info(LogCategory.AUTH, 'RouteGuard: Redirecting to login', {
        currentPath,
        loginUrl,
        fallbackUrl,
      });

      router.replace(loginUrl);
    }
  }, [requireAuth, isInitialized, isAuthenticated, isLoading, router, fallbackUrl]);

  // If no auth required, render children immediately
  if (!requireAuth) {
    logger.debug(LogCategory.AUTH, 'RouteGuard: No auth required, allowing access');
    return <>{children}</>;
  }

  // Show loading while auth is initializing
  if (!isInitialized || isLoading) {
    // logger.debug(LogCategory.AUTH, 'RouteGuard: Showing loading state', {
    //   isInitialized,
    //   isLoading,
    // });

    return loadingComponent || (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loading size="lg" variant="spinner" description="Checking authentication..." />
      </div>
    );
  }

  // Show loading while redirecting to login if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loading size="lg" variant="spinner" description="Redirecting to login..." />
      </div>
    );
  }

  // Check role requirements
  if (requiredRoles.length > 0) {
    const hasRequiredRoles = requireAllRoles
      ? hasAllRoles(requiredRoles)
      : hasAnyRole(requiredRoles);

    if (!hasRequiredRoles) {
      logger.warn(LogCategory.AUTH, 'RouteGuard: Insufficient roles', {
        requiredRoles,
        userRoles,
        requireAllRoles,
        hasRequiredRoles,
      });

      // Show custom unauthorized component or default
      return unauthorizedComponent || (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-error/20 rounded-full flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-error" />
              </div>
              <CardTitle className="text-error">
                Access Denied
              </CardTitle>
              <CardDescription>
                You don&apos;t have the required permissions to access this page.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-error/10 p-3 rounded-lg">
                <div className="flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 text-error mt-0.5 flex-shrink-0" />
                  <div className="text-sm">
                    <p className="font-medium text-error">
                      Required {requireAllRoles ? 'all' : 'any'} of these roles:
                    </p>
                    <ul className="mt-1 text-error/80">
                      {requiredRoles.map((role) => (
                        <li key={role} className="flex items-center space-x-1">
                          <Users className="w-3 h-3" />
                          <span>{role}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="bg-info/10 p-3 rounded-lg">
                <div className="flex items-start space-x-2">
                  <Lock className="w-4 h-4 text-info mt-0.5 flex-shrink-0" />
                  <div className="text-sm">
                    <p className="font-medium text-info">
                      Your current roles:
                    </p>
                    {userRoles.length > 0 ? (
                      <ul className="mt-1 text-info/80">
                        {userRoles.map((role) => (
                          <li key={role} className="flex items-center space-x-1">
                            <Users className="w-3 h-3" />
                            <span>{role}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-info/80">
                        No roles assigned
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <Button
                  onClick={() => router.back()}
                  variant="outline"
                  className="w-full"
                >
                  Go Back
                </Button>
                <Button
                  onClick={() => router.push('/')}
                  className="w-full"
                >
                  Go to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }
  }

  // All checks passed, render children
  logger.debug(LogCategory.AUTH, 'RouteGuard: Access granted', {
    user: getUserDisplayName(),
    userRoles,
    requiredRoles,
  });

  return <>{children}</>;
}

// Convenience components for common protection patterns
export function RequireAuth({ children }: { children: ReactNode }) {
  return (
    <RouteGuard requireAuth>
      {children}
    </RouteGuard>
  );
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  return (
    <RouteGuard requireAuth requiredRoles={[UserRole.ADMIN]}>
      {children}
    </RouteGuard>
  );
}

export function RequireModerator({ children }: { children: ReactNode }) {
  return (
    <RouteGuard requireAuth requiredRoles={[UserRole.ADMIN, UserRole.MODERATOR]}>
      {children}
    </RouteGuard>
  );
}

export function RequireRoles({
  children,
  roles,
  requireAll = false
}: {
  children: ReactNode;
  roles: UserRole[];
  requireAll?: boolean;
}) {
  return (
    <RouteGuard requireAuth requiredRoles={roles} requireAllRoles={requireAll}>
      {children}
    </RouteGuard>
  );
}
