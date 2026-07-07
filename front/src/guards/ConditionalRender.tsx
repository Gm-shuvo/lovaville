'use client';

import { useAuth, useIsAuthenticated, useUserRoles } from '@/hooks/useAuth';
import { UserRole } from '@app/common/enums/user-role.enum';
import { ReactNode } from 'react';

interface ConditionalRenderProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface RoleBasedProps extends ConditionalRenderProps {
  roles: UserRole[];
  requireAll?: boolean; // true = user must have ALL roles, false = user must have ANY role
}

/**
 * Show content only if user is authenticated
 *
 * @example
 * <ShowIfAuthenticated>
 *   <UserDashboard />
 * </ShowIfAuthenticated>
 *
 * <ShowIfAuthenticated fallback={<LoginPrompt />}>
 *   <ProtectedContent />
 * </ShowIfAuthenticated>
 */
export function ShowIfAuthenticated({ children, fallback = null }: ConditionalRenderProps) {
  const { isAuthenticated, isInitialized } = useIsAuthenticated();

  // Don't render anything until auth is initialized
  if (!isInitialized) {
    return null;
  }

  return isAuthenticated ? <>{children}</> : <>{fallback}</>;
}

/**
 * Show content only if user is NOT authenticated
 *
 * @example
 * <ShowIfNotAuthenticated>
 *   <LoginForm />
 * </ShowIfNotAuthenticated>
 */
export function ShowIfNotAuthenticated({ children, fallback = null }: ConditionalRenderProps) {
  const { isAuthenticated, isInitialized } = useIsAuthenticated();

  // Don't render anything until auth is initialized
  if (!isInitialized) {
    return null;
  }

  return !isAuthenticated ? <>{children}</> : <>{fallback}</>;
}

/**
 * Show content only if user has specific role(s)
 *
 * @example
 * // Show if user has ANY of the specified roles
 * <ShowIfRole roles={[UserRole.ADMIN, UserRole.MODERATOR]}>
 *   <ModerationPanel />
 * </ShowIfRole>
 *
 * // Show if user has ALL of the specified roles
 * <ShowIfRole roles={[UserRole.ADMIN, UserRole.MODERATOR]} requireAll>
 *   <SuperAdminPanel />
 * </ShowIfRole>
 *
 * // With fallback content
 * <ShowIfRole roles={[UserRole.ADMIN]} fallback={<AccessDenied />}>
 *   <AdminTools />
 * </ShowIfRole>
 */
export function ShowIfRole({ children, roles, requireAll = false, fallback = null }: RoleBasedProps) {
  const { hasAnyRole, hasAllRoles } = useUserRoles();

  const hasRequiredRoles = requireAll
    ? hasAllRoles(roles)
    : hasAnyRole(roles);

  return hasRequiredRoles ? <>{children}</> : <>{fallback}</>;
}

/**
 * Show content only if user is an admin
 *
 * @example
 * <ShowIfAdmin>
 *   <AdminPanel />
 * </ShowIfAdmin>
 *
 * <ShowIfAdmin fallback={<NotAuthorized />}>
 *   <DeleteButton />
 * </ShowIfAdmin>
 */
export function ShowIfAdmin({ children, fallback = null }: ConditionalRenderProps) {
  return (
    <ShowIfRole roles={[UserRole.ADMIN]} fallback={fallback}>
      {children}
    </ShowIfRole>
  );
}

/**
 * Show content only if user is a moderator or admin
 *
 * @example
 * <ShowIfModerator>
 *   <ModerationTools />
 * </ShowIfModerator>
 */
export function ShowIfModerator({ children, fallback = null }: ConditionalRenderProps) {
  return (
    <ShowIfRole roles={[UserRole.ADMIN, UserRole.MODERATOR]} fallback={fallback}>
      {children}
    </ShowIfRole>
  );
}

/**
 * Show content only if user is a regular user (not admin or moderator)
 *
 * @example
 * <ShowIfUser>
 *   <UserOnlyFeatures />
 * </ShowIfUser>
 */
export function ShowIfUser({ children, fallback = null }: ConditionalRenderProps) {
  return (
    <ShowIfRole roles={[UserRole.USER]} fallback={fallback}>
      {children}
    </ShowIfRole>
  );
}

/**
 * Advanced conditional render based on custom condition function
 *
 * @example
 * <ConditionalRender
 *   condition={(auth) => auth.isAuthenticated && auth.user?.email.endsWith('@company.com')}
 *   fallback={<ExternalUserMessage />}
 * >
 *   <InternalToolsAccess />
 * </ConditionalRender>
 */
interface ConditionalRenderAdvancedProps extends ConditionalRenderProps {
  condition: (auth: ReturnType<typeof useAuth>) => boolean;
}

export function ConditionalRender({ condition, children, fallback = null }: ConditionalRenderAdvancedProps) {
  const auth = useAuth();

  // Don't render anything until auth is initialized
  if (!auth.isInitialized) {
    return null;
  }

  const shouldShow = condition(auth);
  return shouldShow ? <>{children}</> : <>{fallback}</>;
}

/**
 * Wrapper component that shows loading state, then renders children based on auth status
 *
 * @example
 * <AuthAwareRender
 *   loading={<LoadingSpinner />}
 *   authenticated={<Dashboard />}
 *   unauthenticated={<LoginPage />}
 * />
 */
interface AuthAwareRenderProps {
  loading?: ReactNode;
  authenticated: ReactNode;
  unauthenticated: ReactNode;
}

export function AuthAwareRender({
  loading = null,
  authenticated,
  unauthenticated
}: AuthAwareRenderProps) {
  const { isAuthenticated, isInitialized } = useIsAuthenticated();

  if (!isInitialized) {
    return <>{loading}</>;
  }

  return isAuthenticated ? <>{authenticated}</> : <>{unauthenticated}</>;
}

/**
 * Navigation item that shows/hides based on auth and roles
 *
 * @example
 * <AuthNavItem href="/admin" requiredRoles={[UserRole.ADMIN]}>
 *   Admin Panel
 * </AuthNavItem>
 *
 * <AuthNavItem href="/dashboard" requireAuth>
 *   Dashboard
 * </AuthNavItem>
 */
interface AuthNavItemProps {
  children: ReactNode;
  href: string;
  requireAuth?: boolean;
  requiredRoles?: UserRole[];
  requireAll?: boolean;
  className?: string;
  onClick?: () => void;
}

export function AuthNavItem({
  children,
  href,
  requireAuth = false,
  requiredRoles = [],
  requireAll = false,
  className = '',
  onClick
}: AuthNavItemProps) {
  const { isAuthenticated } = useIsAuthenticated();
  const { hasAnyRole, hasAllRoles } = useUserRoles();

  // Check authentication requirement
  if (requireAuth && !isAuthenticated) {
    return null;
  }

  // Check role requirements
  if (requiredRoles.length > 0) {
    const hasRequiredRoles = requireAll
      ? hasAllRoles(requiredRoles)
      : hasAnyRole(requiredRoles);

    if (!hasRequiredRoles) {
      return null;
    }
  }

  return (
    <a
      href={href}
      className={className}
      onClick={onClick}
    >
      {children}
    </a>
  );
}

// Export all components
export {
    ShowIfAdmin as IfAdmin, ShowIfAuthenticated as IfAuthenticated, ShowIfModerator as IfModerator, ShowIfNotAuthenticated as IfNotAuthenticated,
    ShowIfRole as IfRole, ShowIfUser as IfUser
};
