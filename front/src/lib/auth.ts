import { UserRole } from '@app/common/enums/user-role.enum';

/**
 * Auth utility functions for token management and user permissions
 * Updated for HTTP-only cookie-based refresh token handling
 */

// JWT Token utilities (access tokens only)
export const tokenUtils = {
  /**
   * Decode JWT token payload
   */
  decode: (token: string): Record<string, unknown> | null => {
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload));
    } catch (error) {
      console.error('Failed to decode token:', error);
      return null;
    }
  },

  /**
   * Check if token is expired
   */
  isExpired: (token: string, bufferSeconds?: number): boolean => {
    const payload = tokenUtils.decode(token);
    if (!payload || typeof payload.exp !== 'number') {
      return true;
    }

    const currentTime = Math.floor(Date.now() / 1000);
    const issuedAt = typeof payload.iat === 'number' ? payload.iat : currentTime;
    const tokenLifetime = payload.exp - issuedAt;

    // Smart buffer: use smaller buffer for short-lived tokens (debugging)
    // For tokens with lifetime < 60 seconds, use 25% of lifetime as buffer
    // For normal tokens, use default 30 seconds
    const defaultBuffer = bufferSeconds !== undefined ? bufferSeconds :
      (tokenLifetime < 60 ? Math.max(1, Math.floor(tokenLifetime * 0.25)) : 30);

    const isExpired = payload.exp < (currentTime + defaultBuffer);

    // Enhanced logging for debugging
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 Token expiration check:', {
        tokenLifetime: `${tokenLifetime}s`,
        timeRemaining: `${payload.exp - currentTime}s`,
        bufferUsed: `${defaultBuffer}s`,
        isExpired,
        expiresAt: new Date(payload.exp * 1000).toLocaleTimeString(),
        currentTime: new Date(currentTime * 1000).toLocaleTimeString(),
      });
    }

    return isExpired;
  },

  /**
   * Get token expiration date
   */
  getExpiration: (token: string): Date | null => {
    const payload = tokenUtils.decode(token);
    if (!payload || typeof payload.exp !== 'number') {
      return null;
    }

    return new Date(payload.exp * 1000);
  },

  /**
   * Get user ID from token
   */
  getUserId: (token: string): string | null => {
    const payload = tokenUtils.decode(token);
    return payload?.sub as string || null;
  },

  /**
   * Get user roles from token
   */
  getRoles: (token: string): UserRole[] => {
    const payload = tokenUtils.decode(token);
    return (payload?.roles as UserRole[]) || [];
  },
};

// Permission utilities
export const permissionUtils = {
  /**
   * Check if user has specific role
   */
  hasRole: (userRoles: UserRole[] | undefined, requiredRole: UserRole): boolean => {
    return Boolean(userRoles?.includes(requiredRole));
  },

  /**
   * Check if user has any of the specified roles
   */
  hasAnyRole: (userRoles: UserRole[] | undefined, requiredRoles: UserRole[]): boolean => {
    return Boolean(userRoles?.some(role => requiredRoles.includes(role)));
  },

  /**
   * Check if user has all of the specified roles
   */
  hasAllRoles: (userRoles: UserRole[] | undefined, requiredRoles: UserRole[]): boolean => {
    return Boolean(userRoles && requiredRoles.every(role => userRoles.includes(role)));
  },

  /**
   * Check if user is admin
   */
  isAdmin: (userRoles: UserRole[] | undefined): boolean => {
    return permissionUtils.hasRole(userRoles, UserRole.ADMIN);
  },

  /**
   * Check if user is moderator or admin
   */
  canModerate: (userRoles: UserRole[] | undefined): boolean => {
    return permissionUtils.hasAnyRole(userRoles, [UserRole.ADMIN, UserRole.MODERATOR]);
  },
};

// Storage utilities (simplified - no refresh token storage)
export const storageUtils = {
  /**
   * Safely get item from localStorage
   */
  getItem: (key: string): string | null => {
    if (typeof window === 'undefined') return null;

    try {
      return localStorage.getItem(key);
    } catch (error) {
      console.error(`Failed to get ${key} from localStorage:`, error);
      return null;
    }
  },

  /**
   * Safely set item in localStorage
   */
  setItem: (key: string, value: string): boolean => {
    if (typeof window === 'undefined') return false;

    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      console.error(`Failed to set ${key} in localStorage:`, error);
      return false;
    }
  },

  /**
   * Safely remove item from localStorage
   */
  removeItem: (key: string): boolean => {
    if (typeof window === 'undefined') return false;

    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Failed to remove ${key} from localStorage:`, error);
      return false;
    }
  },

  /**
   * Clear all auth-related items from localStorage
   * Note: HTTP-only refresh tokens are automatically cleared by the server
   */
  clearAuthStorage: (): void => {
    storageUtils.removeItem('auth-store');
    // Add any other auth-related keys here if needed
    console.log('🧹 Cleared local auth storage (refresh tokens cleared via HTTP-only cookies)');
  },
};

// Route protection utilities
export const routeUtils = {
  /**
   * Get redirect URL after login
   */
  getRedirectUrl: (): string => {
    if (typeof window === 'undefined') return '/';

    const searchParams = new URLSearchParams(window.location.search);
    const redirect = searchParams.get('redirect');

    // Validate redirect URL to prevent open redirect attacks
    if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
      return redirect;
    }

    return '/';
  },

  /**
   * Redirect to login with current page as return URL
   */
  redirectToLogin: (returnUrl?: string): void => {
    if (typeof window === 'undefined') return;

    const currentUrl = returnUrl || window.location.pathname + window.location.search;
    const loginUrl = `/login?redirect=${encodeURIComponent(currentUrl)}`;

    console.log('🔒 Redirecting to login:', loginUrl);
    window.location.href = loginUrl;
  },

  /**
   * Check if route requires authentication
   */
  requiresAuth: (pathname: string): boolean => {
    const publicRoutes = ['/login', '/register', '/forgot-password', '/'];
    return !publicRoutes.includes(pathname);
  },

  /**
   * Check if route requires specific roles
   */
  requiresRoles: (pathname: string): UserRole[] => {
    const roleRoutes: Record<string, UserRole[]> = {
      '/admin': [UserRole.ADMIN],
      '/moderator': [UserRole.ADMIN, UserRole.MODERATOR],
      // Add more role-based routes here
    };

    return roleRoutes[pathname] || [];
  },
};

// Device and session utilities
export const deviceUtils = {
  /**
   * Generate a simple device fingerprint
   */
  getDeviceFingerprint: (): string => {
    if (typeof window === 'undefined') return 'server';

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx?.fillText('Device fingerprint', 2, 2);

    const fingerprint = [
      navigator.userAgent,
      navigator.language,
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
      canvas.toDataURL(),
    ].join('|');

    return btoa(fingerprint).substring(0, 16);
  },

  /**
   * Get device info for login
   */
  getDeviceInfo: () => {
    if (typeof window === 'undefined') {
      return {
        userAgent: 'Server-Side',
        platform: 'Server',
        deviceType: 'server',
      };
    }

    const userAgent = navigator.userAgent;
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
    const isTablet = /iPad|Android(?!.*Mobile)/i.test(userAgent);

    return {
      userAgent,
      platform: navigator.platform,
      deviceType: isMobile ? 'mobile' : isTablet ? 'tablet' : 'desktop',
    };
  },
};

// Validation utilities
export const validationUtils = {
  /**
   * Validate email format
   */
  isValidEmail: (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * Validate password strength
   */
  isStrongPassword: (password: string): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },
};

// Cookie utilities for HTTP-only cookie management
export const cookieUtils = {
  /**
   * Check if HTTP-only cookies are supported
   */
  isSupported: (): boolean => {
    return typeof document !== 'undefined' && Boolean(document.cookie !== undefined);
  },

  /**
   * Clear all auth-related cookies (client-side accessible only)
   * Note: HTTP-only cookies can only be cleared by the server
   */
  clearAuthCookies: (): void => {
    if (typeof document === 'undefined') return;

    // Clear any client-side accessible auth cookies if they exist
    document.cookie = 'authToken=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    console.log('🍪 Cleared client-side auth cookies (HTTP-only cookies cleared by server)');
  },

  /**
   * Get information about cookie support
   */
  getInfo: () => {
    if (typeof window === 'undefined') {
      return { supported: false, httpsOnly: false };
    }

    return {
      supported: cookieUtils.isSupported(),
      httpsOnly: window.location.protocol === 'https:',
      secure: window.location.protocol === 'https:',
    };
  },
};

// Export all utilities
export const authUtils = {
  token: tokenUtils,
  permission: permissionUtils,
  storage: storageUtils,
  route: routeUtils,
  device: deviceUtils,
  validation: validationUtils,
  cookie: cookieUtils,
};

export default authUtils;
