import { useCurrentUser } from '@/hooks/api/useAuthApi';
import { authUtils } from '@/lib/auth';
import {
    useAuthError,
    useAuthToken,
    useIsAuthenticated as useStoreIsAuthenticated,
    useIsInitialized as useStoreIsInitialized
} from '@/store/authStore';
import { UserRole } from '@app/common/enums/user-role.enum';
import { UserStatus } from '@app/common/enums/user-status.enum';
import { useCallback, useMemo } from 'react';

/**
 * Simplified auth hook - focuses on state and permissions
 * For login/logout, use React Query hooks directly from useAuthApi
 */
export function useAuth() {
  // Get user data from React Query
  const { data: user, isLoading: isUserLoading } = useCurrentUser();

  // Get auth state from store
  const token = useAuthToken();
  const isAuthenticated = useStoreIsAuthenticated();
  const isInitialized = useStoreIsInitialized();
  const error = useAuthError();

  // Derive user info
  const userRoles = useMemo(() => {
    return token ? authUtils.token.getRoles(token) : (user?.roles || []);
  }, [token, user?.roles]);

  const userId = useMemo(() => {
    return token ? authUtils.token.getUserId(token) : (user?.id || null);
  }, [token, user?.id]);

  // Remove client-side token expiration check - let backend handle it

  // Permission checking
  const hasRole = useCallback((role: UserRole): boolean => {
    return authUtils.permission.hasRole(userRoles, role);
  }, [userRoles]);

  const hasAnyRole = useCallback((roles: UserRole[]): boolean => {
    return authUtils.permission.hasAnyRole(userRoles, roles);
  }, [userRoles]);

  const hasAllRoles = useCallback((roles: UserRole[]): boolean => {
    return authUtils.permission.hasAllRoles(userRoles, roles);
  }, [userRoles]);

  const isAdmin = useCallback((): boolean => {
    return authUtils.permission.isAdmin(userRoles);
  }, [userRoles]);

  const canModerate = useCallback((): boolean => {
    return authUtils.permission.canModerate(userRoles);
  }, [userRoles]);

  // User display helpers
  const getUserDisplayName = useCallback((): string => {
    if (!user) return 'Unknown User';
    if (user.nickname) return user.nickname;
    return user.email?.split('@')[0] || 'Unknown User';
  }, [user]);

  const getUserInitials = useCallback((): string => {
    if (!user) return 'U';
    if (user.nickname) return user.nickname.charAt(0).toUpperCase();
    if (user.email) return user.email.charAt(0).toUpperCase();
    return 'U';
  }, [user]);

  // 🆕 Status-based access control
  const userStatus = useMemo(() => user?.status, [user?.status]);
  const isPending = useMemo(() => userStatus === UserStatus.PENDING, [userStatus]);
  const isActiveStatus = useMemo(() => userStatus === UserStatus.ACTIVE, [userStatus]);
  const isBlocked = useMemo(() =>
    userStatus === UserStatus.BLOCKED ||
    userStatus === UserStatus.SUSPENDED ||
    userStatus === UserStatus.DELETED,
    [userStatus]
  );
  const canAccessPlatform = useMemo(() => userStatus === UserStatus.ACTIVE, [userStatus]);

  return {
    // State
    user,
    userId,
    userRoles,
    token,
    isAuthenticated,
    isLoading: isUserLoading,
    isInitialized,
    error,

    // 🆕 Status-based access
    userStatus,
    isPending,
    isActiveStatus,
    isBlocked,
    canAccessPlatform,

    // Permissions
    hasRole,
    hasAnyRole,
    hasAllRoles,
    isAdmin,
    canModerate,

    // Utilities
    getUserDisplayName,
    getUserInitials,
  };
}

/**
 * Simple hook for authentication status
 */
export function useIsAuthenticated(): { isAuthenticated: boolean; isInitialized: boolean } {
  const isAuthenticated = useStoreIsAuthenticated();
  const isInitialized = useStoreIsInitialized();
  return { isAuthenticated, isInitialized };
}

/**
 * Simple hook for user roles
 */
export function useUserRoles() {
  const { userRoles, hasRole, hasAnyRole, hasAllRoles, isAdmin, canModerate } = useAuth();
  return {
    roles: userRoles,
    hasRole,
    hasAnyRole,
    hasAllRoles,
    isAdmin,
    canModerate,
  };
}

/**
 * Simple hook for user profile data
 */
export function useUserProfile() {
  const { user, getUserDisplayName, getUserInitials } = useAuth();
  return {
    user,
    displayName: getUserDisplayName(),
    initials: getUserInitials(),
  };
}

export default useAuth;
