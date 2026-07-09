'use client';

import { UserRole } from '@app/common/enums/user-role.enum';
import { ComponentType, ReactNode } from 'react';
import RouteGuard, { RequireAdmin, RequireAuth, RequireModerator } from './RouteGuard';

// Types for HOC props
interface WithAuthOptions {
  requireAuth?: boolean;
  requiredRoles?: UserRole[];
  requireAllRoles?: boolean;
  fallbackUrl?: string;
  loadingComponent?: ReactNode;
  unauthorizedComponent?: ReactNode;
}

/**
 * Higher-order component for authentication and role-based protection
 *
 * @example
 * const ProtectedDashboard = withAuth(Dashboard, {
 *   requireAuth: true,
 *   requiredRoles: [UserRole.USER],
 * });
 *
 * const AdminPanel = withAuth(AdminPanelComponent, {
 *   requireAuth: true,
 *   requiredRoles: [UserRole.ADMIN],
 * });
 */
export function withAuth<P extends object>(
  WrappedComponent: ComponentType<P>,
  options: WithAuthOptions = {}
) {
  const AuthenticatedComponent = (props: P) => {
    return (
      <RouteGuard {...options}>
        <WrappedComponent {...props} />
      </RouteGuard>
    );
  };

  // Set display name for better debugging
  AuthenticatedComponent.displayName = `withAuth(${WrappedComponent.displayName || WrappedComponent.name})`;

  return AuthenticatedComponent;
}

/**
 * HOC that requires user to be authenticated
 *
 * @example
 * const ProtectedProfile = withAuthRequired(ProfileComponent);
 */
export function withAuthRequired<P extends object>(WrappedComponent: ComponentType<P>) {
  return withAuth(WrappedComponent, { requireAuth: true });
}

/**
 * HOC that requires admin role
 *
 * @example
 * const AdminDashboard = withAdminRequired(AdminDashboardComponent);
 */
export function withAdminRequired<P extends object>(WrappedComponent: ComponentType<P>) {
  return withAuth(WrappedComponent, {
    requireAuth: true,
    requiredRoles: [UserRole.ADMIN],
  });
}

/**
 * HOC that requires moderator or admin role
 *
 * @example
 * const ModerationPanel = withModeratorRequired(ModerationPanelComponent);
 */
export function withModeratorRequired<P extends object>(WrappedComponent: ComponentType<P>) {
  return withAuth(WrappedComponent, {
    requireAuth: true,
    requiredRoles: [UserRole.ADMIN, UserRole.MODERATOR],
  });
}

/**
 * HOC that requires specific roles
 *
 * @example
 * const CustomPanel = withRoles(PanelComponent, [UserRole.ADMIN, UserRole.MODERATOR]);
 */
export function withRoles<P extends object>(
  WrappedComponent: ComponentType<P>,
  roles: UserRole[],
  requireAllRoles = false
) {
  return withAuth(WrappedComponent, {
    requireAuth: true,
    requiredRoles: roles,
    requireAllRoles,
  });
}

/**
 * Page wrapper components for common protection patterns
 */

// Basic authenticated page wrapper
export const AuthenticatedPage = ({ children }: { children: ReactNode }) => (
  <RequireAuth>{children}</RequireAuth>
);

// Admin-only page wrapper
export const AdminPage = ({ children }: { children: ReactNode }) => (
  <RequireAdmin>{children}</RequireAdmin>
);

// Moderator page wrapper (admin or moderator)
export const ModeratorPage = ({ children }: { children: ReactNode }) => (
  <RequireModerator>{children}</RequireModerator>
);

/**
 * Layout wrapper with authentication
 * Useful for app directory layouts
 */
export function AuthLayout({
  children,
  requireAuth = true,
  requiredRoles = [],
}: {
  children: ReactNode;
  requireAuth?: boolean;
  requiredRoles?: UserRole[];
}) {
  if (!requireAuth) {
    return <>{children}</>;
  }

  return (
    <RouteGuard requireAuth={requireAuth} requiredRoles={requiredRoles}>
      {children}
    </RouteGuard>
  );
}

export default withAuth;
