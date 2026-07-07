import { BaseResponseDto, UserResponseDto } from '@app/common/client';
import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { LogCategory, logger } from './logger';

const rawApiBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003';
const normalizedApiBaseUrl = rawApiBaseUrl.replace(
  '://localhost',
  '://127.0.0.1'
);

const API_BASE_URL =
  typeof window !== 'undefined' && process.env.NODE_ENV === 'development'
    ? '/api'
    : normalizedApiBaseUrl;

logger.info(LogCategory.API, `API Base URL configured: ${API_BASE_URL}`);

// Create axios instance with cookie support
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true, // Important: Enable cookies for HTTP-only refresh tokens
  headers: {
    'Content-Type': 'application/json',
  },
});

logger.info(LogCategory.API, 'Axios instance created with config', {
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true,
});

// Store update utilities to avoid circular imports
let authStoreRef: {
  getState: () => {
    accessToken: string | null;
    isAuthenticated: boolean;
    clearTokens: () => void;
    setError: (error: string) => void;
  };
} | null = null;

// Initialize store reference
const initializeAuthStoreRef = () => {
  if (!authStoreRef && typeof window !== 'undefined') {
    import('@/store/authStore').then((module) => {
      authStoreRef = module.useAuthStore;
      logger.debug(LogCategory.API, 'Auth store reference initialized');
    });
  }
};

// Initialize immediately
initializeAuthStoreRef();

// Utility to get auth store state safely
const getAuthState = () => {
  if (!authStoreRef) {
    logger.warn(LogCategory.API, 'Auth store not available, initializing...');
    initializeAuthStoreRef();
    return null;
  }
  return authStoreRef.getState();
};

// Clear auth store utility
const clearAuthState = () => {
  const authState = getAuthState();
  if (authState) {
    authState.clearTokens();
    logger.info(LogCategory.API, 'Auth state cleared via interceptor');
  }
};

// Set auth error utility
const setAuthError = (error: string) => {
  const authState = getAuthState();
  if (authState) {
    authState.setError(error);
    logger.debug(LogCategory.API, 'Auth error set via interceptor', { error });
  }
};

// Token refresh Promise to prevent concurrent refresh attempts
let refreshPromise: Promise<void> | null = null;

// Request interceptor - Add auth token
api.interceptors.request.use(
  (config) => {
    const authState = getAuthState();
    const token = authState?.accessToken;

    if (token && authState?.isAuthenticated) {
      config.headers.Authorization = `Bearer ${token}`;
      // logger.debug(LogCategory.API, 'Added auth token to request', {
      //   url: config.url,
      //   method: config.method?.toUpperCase(),
      //   hasToken: !!token,
      //   tokenExpired: token ? authUtils.token.isExpired(token) : null,
      // });
    } else {
      // logger.debug(LogCategory.API, 'No token added to request', {
      //   url: config.url,
      //   method: config.method?.toUpperCase(),
      //   hasToken: !!token,
      //   isAuthenticated: authState?.isAuthenticated,
      // });
    }

    return config;
  },
  (error) => {
    logger.error(LogCategory.API, 'Request interceptor error', error);
    return Promise.reject(error);
  }
);

// Response interceptor - Handle token refresh and errors
api.interceptors.response.use(
  (response) => {
    // logger.debug(LogCategory.API, 'Response interceptor - success', {
    //   status: response.status,
    //   url: response.config?.url,
    //   method: response.config?.method?.toUpperCase(),
    // });
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // logger.debug(LogCategory.API, 'Response interceptor - error', {
    //   status: error.response?.status,
    //   url: originalRequest?.url,
    //   method: originalRequest?.method?.toUpperCase(),
    //   isRetry: originalRequest?._retry,
    // });

    // Handle 401 Unauthorized - attempt token refresh
    if (error.response?.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;

      logger.info(LogCategory.API, 'Received 401, attempting token refresh', {
        url: originalRequest?.url,
      });

      try {
        // Prevent concurrent refresh attempts
        if (!refreshPromise) {
          refreshPromise = refreshTokens();
        }

        await refreshPromise;
        refreshPromise = null;

        // Get updated token and retry original request
        const authState = getAuthState();
        if (authState?.accessToken && authState.isAuthenticated) {
          originalRequest.headers.Authorization = `Bearer ${authState.accessToken}`;

          logger.info(LogCategory.API, 'Token refreshed, retrying original request', {
            url: originalRequest.url,
          });

          return api(originalRequest);
        } else {
          throw new Error('No valid token after refresh');
        }
      } catch (refreshError) {
        logger.error(LogCategory.API, 'Token refresh failed', refreshError);

        // Clear auth state and redirect to login
        clearAuthState();

        // Only redirect if we're not already on login page
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
          const currentPath = window.location.pathname + window.location.search;
          window.location.href = `/login?redirect=${encodeURIComponent(currentPath)}`;
        }

        return Promise.reject(refreshError);
      }
    }

    // Handle other 4xx errors
    if (error.response?.status >= 400 && error.response?.status < 500) {
      const errorMessage = error.response.data?.error ||
                          error.response.data?.message ||
                          error.message ||
                          'Request failed';

      logger.warn(LogCategory.API, 'Client error response', {
        status: error.response.status,
        message: errorMessage,
        url: originalRequest?.url,
      });

      // Set auth error for auth-related endpoints
      if (originalRequest?.url?.includes('/auth/')) {
        setAuthError(errorMessage);
      }
    }

    // Handle 5xx server errors
    if (error.response?.status >= 500) {
      logger.error(LogCategory.API, 'Server error response', {
        status: error.response.status,
        url: originalRequest?.url,
      });

      setAuthError('Server error occurred. Please try again.');
    }

    return Promise.reject(error);
  }
);

// Token refresh function
async function refreshTokens(): Promise<void> {
  logger.info(LogCategory.API, 'Starting token refresh process');

  try {
    const refreshUrl = `${API_BASE_URL}/auth/refresh`;
    logger.debug(LogCategory.API, 'Making refresh request to backend', {
      url: refreshUrl,
      credentials: 'include',
    });

    // Make refresh request (cookies will be sent automatically)
    const response = await fetch(refreshUrl, {
      method: 'POST',
      credentials: 'include', // Important: Include HTTP-only cookies
      headers: {
        'Content-Type': 'application/json',
      },
    });

    logger.debug(LogCategory.API, 'Refresh request completed', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(LogCategory.API, 'Refresh request failed', {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
      });
      throw new Error(`Refresh failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    logger.debug(LogCategory.API, 'Refresh response data', {
      success: data.success,
      hasAccessToken: !!data.data?.accessToken,
      hasData: !!data.data,
    });

    if (!data.success || !data.data?.accessToken) {
      logger.error(LogCategory.API, 'Invalid refresh response format', data);
      throw new Error('Invalid refresh response format');
    }

    // Update auth store with new token via dynamic import
    const { useAuthStore } = await import('@/store/authStore');
    logger.debug(LogCategory.API, 'Updating auth store with new token');
    useAuthStore.getState().setTokens(data.data.accessToken);

    logger.info(LogCategory.API, 'Token refresh successful', {
      hasNewToken: !!data.data.accessToken,
      expiresIn: data.data.expiresIn,
    });
  } catch (error) {
    logger.error(LogCategory.API, 'Token refresh failed', error);
    throw error;
  }
}

// Generic API response type
type ApiResponse<T> = BaseResponseDto<T>;

// Helper function to handle API responses
function handleApiResponse<T>(response: AxiosResponse<ApiResponse<T>>): T {
  // logger.debug(LogCategory.API, 'Handling API response', {
  //   status: response.status,
  //   hasData: !!response.data,
  //   success: response.data?.success,
  //   hasMessage: !!response.data?.message,
  // });

  if (!response.data) {
    const error = new Error('No response data received');
    logger.error(LogCategory.API, 'No response data', {
      status: response.status,
      statusText: response.statusText,
      url: response.config?.url,
    });
    throw error;
  }

  // Handle standardized API responses
  if ('success' in response.data) {
    if (!response.data.success) {
      // Prioritize the specific error message over the generic message
      const errorMessage =
        response.data.error || response.data.message || 'API request failed';
      const error = new Error(errorMessage);
      logger.error(LogCategory.API, 'API request failed', {
        success: response.data.success,
        message: response.data.message,
        error: response.data.error,
        url: response.config?.url,
      });
      throw error;
    }

    // logger.debug(LogCategory.API, 'API request successful', {
    //   message: response.data.message,
    //   hasData: !!response.data.data,
    // });

    return response.data.data as T;
  }

  // For non-standardized responses, return the data as-is
  // logger.debug(
  //   LogCategory.API,
  //   'Non-standardized API response, returning raw data',
  // );
  return response.data as T;
}

// HTTP method helpers
export async function httpGet<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T> {
  // logger.debug(LogCategory.API, `httpGet called`, { url, hasConfig: !!config });

  try {
    const response = await api.get<ApiResponse<T>>(url, config);
    const result = handleApiResponse(response);

    // logger.debug(LogCategory.API, `httpGet completed successfully`, {
    //   url,
    //   resultType: typeof result,
    // });

    return result;
  } catch (error) {
    logger.error(LogCategory.API, `httpGet failed for ${url}`, error);
    throw error;
  }
}

export async function httpPost<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  // logger.debug(LogCategory.API, `httpPost called`, {
  //   url,
  //   hasData: !!data,
  //   hasConfig: !!config,
  //   dataType: typeof data,
  // });

  try {
    const response = await api.post<ApiResponse<T>>(url, data, config);
    const result = handleApiResponse(response);

    // logger.debug(LogCategory.API, `httpPost completed successfully`, {
    //   url,
    //   resultType: typeof result,
    // });

    return result;
  } catch (error) {
    logger.error(LogCategory.API, `httpPost failed for ${url}`, error);
    throw error;
  }
}

export async function httpPut<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  // logger.debug(LogCategory.API, `httpPut called`, {
  //   url,
  //   hasData: !!data,
  //   hasConfig: !!config,
  //   dataType: typeof data,
  // });

  try {
    const response = await api.put<ApiResponse<T>>(url, data, config);
    const result = handleApiResponse(response);

    // logger.debug(LogCategory.API, `httpPut completed successfully`, {
    //   url,
    //   resultType: typeof result,
    // });

    return result;
  } catch (error) {
    logger.error(LogCategory.API, `httpPut failed for ${url}`, error);
    throw error;
  }
}

export async function httpPatch<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  // logger.debug(LogCategory.API, `httpPatch called`, {
  //   url,
  //   hasData: !!data,
  //   hasConfig: !!config,
  //   dataType: typeof data,
  // });

  try {
    const response = await api.patch<ApiResponse<T>>(url, data, config);
    const result = handleApiResponse(response);

    // logger.debug(LogCategory.API, `httpPatch completed successfully`, {
    //   url,
    //   resultType: typeof result,
    // });

    return result;
  } catch (error) {
    logger.error(LogCategory.API, `httpPatch failed for ${url}`, error);
    throw error;
  }
}

export async function httpDelete<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T> {
  // logger.debug(LogCategory.API, `httpDelete called`, {
  //   url,
  //   hasConfig: !!config,
  // });

  try {
    const response = await api.delete<ApiResponse<T>>(url, config);
    const result = handleApiResponse(response);

    // logger.debug(LogCategory.API, `httpDelete completed successfully`, {
    //   url,
    //   resultType: typeof result,
    // });

    return result;
  } catch (error) {
    logger.error(LogCategory.API, `httpDelete failed for ${url}`, error);
    throw error;
  }
}

// Auth-specific API functions
/**
 * Get current authenticated user's information
 * GET /auth/me
 */
export async function getCurrentUser(
  accessToken?: string,
): Promise<UserResponseDto> {
  // logger.debug(LogCategory.API, 'getCurrentUser called', {
  //   hasProvidedToken: !!accessToken,
  // });

  try {
    const config: AxiosRequestConfig = {};

    // If token is provided, use it directly (for login flow)
    if (accessToken) {
      config.headers = {
        Authorization: `Bearer ${accessToken}`,
      };
    }
    // Otherwise, rely on the interceptor to get token from localStorage

    const result = await httpGet<UserResponseDto>('/auth/me', config);

    // Convert dateOfBirth string to Date object (only if present)
    const userData: UserResponseDto = {
      ...result,
      dateOfBirth: result.dateOfBirth ? new Date(result.dateOfBirth) : undefined,
    };

    // logger.debug(LogCategory.API, 'getCurrentUser completed successfully', {
    //   userId: userData.id,
    //   email: userData.email,
    //   roles: userData.roles,
    //   dateOfBirthType: typeof userData.dateOfBirth,
    //   usedProvidedToken: !!accessToken,
    // });

    return userData;
  } catch (error) {
    logger.error(LogCategory.API, 'getCurrentUser failed', error);
    throw error;
  }
}

// Export configured axios instance for advanced use cases
// Export token refresh function for use in other parts of the app
export { api as axiosInstance, api as apiClient, refreshTokens as refreshAuthTokens };

logger.info(LogCategory.API, 'API module initialized successfully', {
  baseURL: API_BASE_URL,
  interceptorsConfigured: true,
  helpersExported: [
    'httpGet',
    'httpPost',
    'httpPut',
    'httpPatch',
    'httpDelete',
    'getCurrentUser',
  ],
});
