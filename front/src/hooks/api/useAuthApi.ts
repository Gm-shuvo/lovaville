'use client';

import { UseMutationResult, UseQueryResult, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { getCurrentUser, httpGet, httpPatch, httpPost } from '@/lib/api';
import { authFlowUtils } from '@/lib/auth-flow-utils';
import { UpdateUserFormData } from '@/lib/validations/user';
import { useAuthStore } from '@/store/authStore';
import type {
  LoginDto,
  RegisterDto,
  SessionResponseDto,
  SessionStatsDto,
  UserResponseDto
} from '@app/common/client';
import { AUTH_ROUTES } from '@app/microservices/routes/auth.routes';

// Types for our API responses (without refresh token due to HTTP-only cookies)
type LoginResponse = {
  accessToken: string;
  sessionToken: string;
  expiresIn: number;
};

/**
 * Current user query hook
 */
export function useCurrentUser(): UseQueryResult<UserResponseDto, Error> {
  const { accessToken, isInitialized } = useAuthStore();

  return useQuery({
    queryKey: ['auth', 'currentUser'],
    queryFn: () => getCurrentUser(),
    enabled: isInitialized && !!accessToken,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchInterval: (query) => {
      const user = query.state.data;
      return user?.status === 'PENDING' ? 5000 : false;
    },
    retry: (failureCount, error) => {
      if (error && 'status' in error && error.status === 401) {
        return false;
      }
      return failureCount < 3;
    },
  });
}

/**
 * Login mutation hook
 */
export function useLogin(): UseMutationResult<LoginResponse, Error, LoginDto> {
  const router = useRouter();
  const { setTokens, setError, clearError } = useAuthStore();

  return useMutation({
    mutationFn: (credentials: LoginDto) =>
      httpPost<LoginResponse>(AUTH_ROUTES.login, credentials),

    onSuccess: async (data) => {
      clearError();
      setTokens(data.accessToken);

      // Wait a bit for token to be set, then determine redirect
      setTimeout(async () => {
        try {
          // Get fresh user data to check status
          const userData = await getCurrentUser();
          const fallbackRedirect = new URLSearchParams(window.location.search).get('redirect') || '/';

          // Use centralized flow logic to determine redirect
          const { redirectTo, reason } = await authFlowUtils.determinePostLoginRedirect(userData, fallbackRedirect);

          console.log(`Login redirect: ${redirectTo} (${reason})`);
          router.replace(redirectTo);
        } catch (error) {
          console.error('Post-login flow failed:', error);
          // Don't blindly redirect to profile-setup - redirect to home and let guards handle it
          router.replace('/');
        }
      }, 100);

      // toast.success('Successfully logged in!');
    },

    onError: (error: Error) => {
      console.log(JSON.stringify(error, null, 2));
      const errorMessage = error.message || 'Login failed';
      setError(errorMessage);

      // Handle status-specific error messages
      if (errorMessage.includes('blocked') || errorMessage.includes('suspended') || errorMessage.includes('deleted')) {
        toast.error('Your account has been restricted. Please contact support.');
        router.push('/account-blocked');
      } else {
        toast.error(errorMessage);
      }
    },
  });
}

/**
 * Register mutation hook
 */
export function useRegister(): UseMutationResult<Omit<UserResponseDto, 'password'>, Error, RegisterDto> {
  const { setError, clearError } = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationFn: (userData: RegisterDto) =>
      httpPost<Omit<UserResponseDto, 'password'>>(AUTH_ROUTES.register, userData),

    onSuccess: (data) => {
      clearError();

      if (typeof window !== 'undefined') {
        sessionStorage.setItem('pendingUserId', data.id);
        router.replace('/profile-setup');
      }
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Registration failed';
      setError(errorMessage);
      toast.error(errorMessage);
    },
  });
}

/**
 * Logout mutation hook
 */
export function useLogout(): UseMutationResult<unknown, Error, void> {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { clearTokens, clearError } = useAuthStore();

  return useMutation({
    mutationFn: () => httpPost(AUTH_ROUTES.logout),

    onSuccess: () => {
      clearError();
      clearTokens();

      // Clear all queries (this removes user data from React Query cache)
      queryClient.clear();

      // Clear any pending registration state from sessionStorage
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('pendingUserId');
        sessionStorage.removeItem('pendingUserEmail');
      }

      // toast.success('Successfully logged out');

      // Use replace instead of push to prevent back button issues
      router.replace('/login');
    },

    onError: (error: Error) => {
      // Even if logout fails on server, clear local state
      clearTokens();
      clearError();
      queryClient.clear();

      // Clear any pending registration state from sessionStorage
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('pendingUserId');
        sessionStorage.removeItem('pendingUserEmail');
      }

      const errorMessage = error.message || 'Logout completed with warnings';
      toast.error(errorMessage);

      // Use replace instead of push to prevent back button issues
      router.replace('/login');
    },
  });
}

/**
 * Logout all devices mutation hook
 */
export function useLogoutAll(): UseMutationResult<unknown, Error, void> {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { clearTokens, clearError } = useAuthStore();

  return useMutation({
    mutationFn: () => httpPost(AUTH_ROUTES.logoutAll),

    onSuccess: () => {
      clearError();
      clearTokens();
      queryClient.clear();

      // Clear any pending registration state from sessionStorage
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('pendingUserId');
        sessionStorage.removeItem('pendingUserEmail');
      }

      // toast.success('Logged out from all devices');

      // Use replace instead of push to prevent back button issues
      router.replace('/login');
    },

    onError: (error: Error) => {
      clearTokens();
      clearError();
      queryClient.clear();

      // Clear any pending registration state from sessionStorage
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('pendingUserId');
        sessionStorage.removeItem('pendingUserEmail');
      }

      const errorMessage = error.message || 'Logout all completed with warnings';
      toast.error(errorMessage);

      // Use replace instead of push to prevent back button issues
      router.replace('/login');
    },
  });
}

/**
 * Get user sessions query hook
 */
export function useUserSessions(userId: string, enabled = true): UseQueryResult<SessionResponseDto[], Error> {
  return useQuery({
    queryKey: ['userSessions', userId],
    queryFn: () => httpGet<SessionResponseDto[]>(`${AUTH_ROUTES.getUserSessions}/${userId}`),
    enabled: enabled && !!userId,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

/**
 * Get session stats query hook
 */
export function useSessionStats(userId: string, enabled = true): UseQueryResult<SessionStatsDto, Error> {
  return useQuery({
    queryKey: ['sessionStats', userId],
    queryFn: () => httpGet<SessionStatsDto>(`${AUTH_ROUTES.getSessionStats}/${userId}`),
    enabled: enabled && !!userId,
    staleTime: 60 * 1000, // 1 minute
  });
}

/**
 * Terminate session mutation hook
 */
export function useTerminateSession(): UseMutationResult<unknown, Error, string> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) =>
      httpPost(`${AUTH_ROUTES.terminateSession}/${sessionId}`),

    onSuccess: () => {
      // Invalidate sessions queries
      queryClient.invalidateQueries({ queryKey: ['userSessions'] });
      queryClient.invalidateQueries({ queryKey: ['sessionStats'] });

      // toast.success('Session terminated successfully');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to terminate session';
      toast.error(errorMessage);
    },
  });
}

/**
 * Emergency revoke mutation hook
 */
export function useEmergencyRevoke(): UseMutationResult<unknown, Error, { userId: string; reason: string }> {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { clearTokens } = useAuthStore();

  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason: string }) =>
      httpPost(AUTH_ROUTES.emergencyRevoke, { userId, reason }),

    onSuccess: () => {
      clearTokens();
      queryClient.clear();

      // toast.success('Emergency revoke completed');
      router.push('/login');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Emergency revoke failed';
      toast.error(errorMessage);
    },
  });
}

/**
 * Update current user mutation hook
 */
export function useUpdateUser(): UseMutationResult<UserResponseDto, Error, UpdateUserFormData> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userData: UpdateUserFormData) =>
      httpPatch<UserResponseDto>('/users/me', userData),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] });
      toast.success('Profile updated successfully!');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to update profile';
      toast.error(errorMessage);
    },
  });
}

export function useForgotPassword(): UseMutationResult<{ success: boolean; message: string }, Error, { email: string }> {
  return useMutation({
    mutationFn: (data: { email: string }) =>
      httpPost<{ success: boolean; message: string }>('/auth/forgot-password', data),

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to send reset email';
      toast.error(errorMessage);
    },
  });
}

export function useResetPassword(): UseMutationResult<
  { success: boolean; message: string },
  Error,
  { token: string; newPassword: string; confirmPassword: string }
> {
  return useMutation({
    mutationFn: (data: { token: string; newPassword: string; confirmPassword: string }) =>
      httpPost<{ success: boolean; message: string }>('/auth/reset-password', data),

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to reset password';
      toast.error(errorMessage);
    },
  });
}

// Combined return type
type UseAuthApiReturn = {
  login: UseMutationResult<LoginResponse, Error, LoginDto>;
  register: UseMutationResult<Omit<UserResponseDto, 'password'>, Error, RegisterDto>;
  logout: UseMutationResult<unknown, Error, void>;
  logoutAll: UseMutationResult<unknown, Error, void>;
  emergencyRevoke: UseMutationResult<unknown, Error, { userId: string; reason: string }>;
  isLoading: boolean;
  isLoginLoading: boolean;
  isRegisterLoading: boolean;
  isLogoutLoading: boolean;
  loginUser: (variables: LoginDto) => void;
  registerUser: (variables: RegisterDto) => void;
  logoutUser: () => void;
  logoutAllDevices: () => void;
  performEmergencyRevoke: (variables: { userId: string; reason: string }) => void;
};

/**
 * Combined auth API hook for convenience
 */
export function useAuthApi(): UseAuthApiReturn {
  const login = useLogin();
  const register = useRegister();
  const logout = useLogout();
  const logoutAll = useLogoutAll();
  const emergencyRevoke = useEmergencyRevoke();

  return {
    // Mutations
    login,
    register,
    logout,
    logoutAll,
    emergencyRevoke,

    // Loading states
    isLoading: login.isPending || register.isPending || logout.isPending || logoutAll.isPending,
    isLoginLoading: login.isPending,
    isRegisterLoading: register.isPending,
    isLogoutLoading: logout.isPending,

    // Actions
    loginUser: login.mutate,
    registerUser: register.mutate,
    logoutUser: logout.mutate,
    logoutAllDevices: logoutAll.mutate,
    performEmergencyRevoke: emergencyRevoke.mutate,
  };
}

export default useAuthApi;
