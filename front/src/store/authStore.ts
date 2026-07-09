'use client';

import { authUtils } from '@/lib/auth';
import { LogCategory, logger } from '@/lib/logger';
import { UserRole } from '@app/common/enums/user-role.enum';
import { create } from 'zustand';
import { devtools, persist, subscribeWithSelector } from 'zustand/middleware';

// Types
interface AuthState {
  // Core state
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  error: string | null;

  // Actions
  setTokens: (accessToken: string) => void;
  clearTokens: () => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  initialize: () => void;

  // Computed getters
  getUserId: () => string | null;
  getUserRoles: () => UserRole[];
  isTokenExpired: () => boolean;
}

// Storage configuration
const STORAGE_KEY = 'auth-store';

// Custom logger for auth store
const storeLogger = {
  info: (message: string, data?: unknown) =>
    logger.info(LogCategory.AUTH, `AuthStore: ${message}`, data),
  debug: (message: string, data?: unknown) =>
    logger.debug(LogCategory.AUTH, `AuthStore: ${message}`, data),
  error: (message: string, data?: unknown) =>
    logger.error(LogCategory.AUTH, `AuthStore: ${message}`, data),
  warn: (message: string, data?: unknown) =>
    logger.warn(LogCategory.AUTH, `AuthStore: ${message}`, data),
};

/**
 * Zustand Auth Store with persistence and automatic token validation
 *
 * Features:
 * - Automatic localStorage persistence
 * - Token validation and expiration checking
 * - Error state management
 * - Computed getters for user info
 * - DevTools integration for debugging
 */
export const useAuthStore = create<AuthState>()(
  devtools(
    subscribeWithSelector(
      persist(
        (set, get) => ({
          // Initial state
          accessToken: null,
          isAuthenticated: false,
          isInitialized: false,
          error: null,

          // Actions
          setTokens: (accessToken: string) => {
            storeLogger.info('Setting new tokens', {
              hasAccessToken: !!accessToken,
              tokenLength: accessToken?.length,
            });

            // Enhanced token validation with debugging
            if (!accessToken) {
              storeLogger.warn('Attempted to set empty/null token');
              set({
                accessToken: null,
                isAuthenticated: false,
                error: 'Invalid token provided',
              });
              return;
            }

            // Check if token is expired with detailed logging
            const isExpired = authUtils.token.isExpired(accessToken);
            if (isExpired) {
              const tokenPayload = authUtils.token.decode(accessToken);
              storeLogger.warn('Attempted to set expired token', {
                tokenExp: tokenPayload?.exp,
                currentTime: Math.floor(Date.now() / 1000),
                timeRemaining:
                  typeof tokenPayload?.exp === 'number'
                    ? tokenPayload.exp - Math.floor(Date.now() / 1000)
                    : 'unknown',
              });
              set({
                accessToken: null,
                isAuthenticated: false,
                error: 'Token has expired',
              });
              return;
            }

            const userId = authUtils.token.getUserId(accessToken);
            const roles = authUtils.token.getRoles(accessToken);

            storeLogger.info('Tokens set successfully', {
              userId,
              roles,
              tokenExpiry: authUtils.token.getExpiration(accessToken),
            });

            set({
              accessToken,
              isAuthenticated: true,
              error: null,
            });
          },

          clearTokens: () => {
            storeLogger.info('Clearing all tokens and auth state');

            // Clear localStorage auth data
            authUtils.storage.clearAuthStorage();

            set({
              accessToken: null,
              isAuthenticated: false,
              error: null,
            });
          },

          setError: (error: string | null) => {
            storeLogger.debug('Setting auth error', { error });
            set({ error });
          },

          clearError: () => {
            storeLogger.debug('Clearing auth error');
            set({ error: null });
          },

          initialize: () => {
            storeLogger.info('Initializing auth store');

            const state = get();

            // If already initialized, don't re-initialize
            if (state.isInitialized) {
              storeLogger.debug('Auth store already initialized');
              return;
            }

            // Check if we have a stored token
            if (state.accessToken) {
              const isExpired = authUtils.token.isExpired(state.accessToken);

              if (isExpired) {
                storeLogger.info(
                  'Stored token expired during initialization - attempting proactive refresh',
                  {
                    userId: authUtils.token.getUserId(state.accessToken),
                    timeRemaining: authUtils.token.getExpiration(
                      state.accessToken,
                    ),
                  },
                );

                // Set as authenticated temporarily so that useCurrentUser query can run
                set({ isAuthenticated: true });

                // Proactively attempt refresh by making a test API call
                // This will trigger the interceptor to refresh the token
                setTimeout(async () => {
                  try {
                    storeLogger.info(
                      'Making proactive API call to trigger token refresh',
                    );
                    // Import the API function dynamically to avoid circular dependency
                    const { getCurrentUser } = await import('@/lib/api');
                    await getCurrentUser();
                  } catch (error) {
                    const errorMessage =
                      error instanceof Error ? error.message : 'Unknown error';
                    storeLogger.debug(
                      'Proactive refresh API call completed (error expected if token invalid)',
                      { error: errorMessage },
                    );
                    // Error is expected if token is truly invalid - interceptor will handle it
                  }
                }, 100); // Small delay to ensure store is fully initialized
              } else {
                storeLogger.info('Valid token found during initialization', {
                  userId: authUtils.token.getUserId(state.accessToken),
                  roles: authUtils.token.getRoles(state.accessToken),
                });
                set({ isAuthenticated: true });
              }
            }

            set({ isInitialized: true });
            storeLogger.info('Auth store initialization complete');
          },

          // Computed getters
          getUserId: () => {
            const { accessToken } = get();
            return accessToken ? authUtils.token.getUserId(accessToken) : null;
          },

          getUserRoles: () => {
            const { accessToken } = get();
            return accessToken ? authUtils.token.getRoles(accessToken) : [];
          },

          isTokenExpired: () => {
            const { accessToken } = get();
            return accessToken ? authUtils.token.isExpired(accessToken) : true;
          },
        }),
        {
          name: STORAGE_KEY,
          partialize: state => ({
            // Only persist these fields
            accessToken: state.accessToken,
            isAuthenticated: state.isAuthenticated,
          }),
          onRehydrateStorage: () => state => {
            // storeLogger.info('Rehydrating auth store from localStorage', {
            //   hasToken: !!state?.accessToken,
            //   isAuthenticated: state?.isAuthenticated,
            // });

            // Auto-initialize after rehydration
            if (state) {
              state.initialize();
            }
          },
        },
      ),
    ),
    {
      name: 'auth-store',
      enabled: process.env.NODE_ENV === 'development',
    },
  ),
);

// Selector hooks for specific state slices
export const useAccessToken = () => useAuthStore(state => state.accessToken);
export const useIsAuthenticated = () =>
  useAuthStore(state => state.isAuthenticated);
export const useIsInitialized = () =>
  useAuthStore(state => state.isInitialized);
export const useAuthError = () => useAuthStore(state => state.error);
export const useAuthToken = () => useAuthStore(state => state.accessToken);

// Action hooks
export const useAuthActions = () =>
  useAuthStore(state => ({
    setTokens: state.setTokens,
    clearTokens: state.clearTokens,
    setError: state.setError,
    clearError: state.clearError,
    initialize: state.initialize,
  }));

// Computed hooks
export const useAuthComputed = () =>
  useAuthStore(state => ({
    getUserId: state.getUserId,
    getUserRoles: state.getUserRoles,
    isTokenExpired: state.isTokenExpired,
  }));

// Note: Auth store initialization is handled automatically by onRehydrateStorage
// Removed manual initialization to prevent double initialization race conditions

// Subscribe to token changes for debugging
if (process.env.NODE_ENV === 'development') {
  useAuthStore.subscribe(
    state => state.accessToken,
    (token, prevToken) => {
      storeLogger.debug('Token changed', {
        hadToken: !!prevToken,
        hasToken: !!token,
        tokenExpired: token ? authUtils.token.isExpired(token) : null,
      });
    },
  );
}

export default useAuthStore;
