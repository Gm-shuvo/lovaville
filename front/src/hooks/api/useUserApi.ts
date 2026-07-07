'use client';

import { UseMutationResult, UseQueryResult, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { httpDelete, httpGet, httpPost } from '@/lib/api';
import { USER_ROUTES } from '@app/microservices';

import { UserResponseDto } from '@app/common/client';

interface SearchUsersParams {
  query?: string;
  location?: string;
  country?: string;
  genderIdentities?: string[];
  relationshipStatuses?: string[];
  minAge?: number;
  maxAge?: number;
  limit?: number;
  offset?: number;
}

/**
 * Get user by ID query hook
 */
export function useUser(
  userId: string,
  enabled = true,
): UseQueryResult<UserResponseDto, Error> {
  return useQuery({
    queryKey: ['users', 'detail', userId],
    queryFn: () => httpGet<UserResponseDto>(`${USER_ROUTES.getUserById.replace(':id', userId)}`),
    enabled: enabled && !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get user by slug query hook
 */
export function useUserBySlug(
  slug: string,
  enabled = true,
): UseQueryResult<UserResponseDto, Error> {
  return useQuery({
    queryKey: ['users', 'slug', slug],
    queryFn: () => httpGet<UserResponseDto>(`${USER_ROUTES.getUserBySlug.replace(':slug', slug)}`),
    enabled: enabled && !!slug,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Search users query hook with advanced filters
 */
export function useSearchUsers(
  params: SearchUsersParams,
  enabled = true,
): UseQueryResult<UserResponseDto[], Error> {
  const searchParams = new URLSearchParams();

  // Add query param if provided
  if (params.query) {
    searchParams.append('query', params.query);
  }

  // Add location param if provided
  if (params.location) {
    searchParams.append('location', params.location);
  }

  // Add country param if provided
  if (params.country) {
    searchParams.append('country', params.country);
  }

  // Add gender identities (multiple values)
  if (params.genderIdentities && params.genderIdentities.length > 0) {
    params.genderIdentities.forEach(gender => {
      searchParams.append('genderIdentities', gender);
    });
  }

  // Add relationship statuses (multiple values)
  if (params.relationshipStatuses && params.relationshipStatuses.length > 0) {
    params.relationshipStatuses.forEach(status => {
      searchParams.append('relationshipStatuses', status);
    });
  }

  // Add age filters
  if (params.minAge !== undefined) {
    searchParams.append('minAge', params.minAge.toString());
  }

  if (params.maxAge !== undefined) {
    searchParams.append('maxAge', params.maxAge.toString());
  }

  // Add pagination params
  if (params.limit) {
    searchParams.append('limit', params.limit.toString());
  }

  if (params.offset) {
    searchParams.append('offset', params.offset.toString());
  }

  // Check if at least one filter is provided
  const hasFilters = params.query || params.location || params.country ||
    (params.genderIdentities && params.genderIdentities.length > 0) ||
    (params.relationshipStatuses && params.relationshipStatuses.length > 0) ||
    params.minAge !== undefined || params.maxAge !== undefined;

  return useQuery<UserResponseDto[], Error>({
    queryKey: ['users', 'search', params],
    queryFn: () => httpGet<UserResponseDto[]>(`${USER_ROUTES.searchUsers}?${searchParams}`),
    enabled: Boolean(enabled && hasFilters), // Only search when at least one filter is provided
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: (failureCount, error) => {
      // Don't retry on client errors
      if (error && 'status' in error && typeof error.status === 'number' && error.status >= 400 && error.status < 500) {
        return false;
      }
      return failureCount < 2;
    },
  });
}

/**
 * List all users query hook (admin only)
 */
export function useUsers(
  enabled = true,
): UseQueryResult<UserResponseDto[], Error> {
  return useQuery({
    queryKey: ['users', 'list'],
    queryFn: () => httpGet<UserResponseDto[]>(USER_ROUTES.listUsers),
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}


interface DeleteAccountRequest {
  password: string;
  reason?: string;
}

interface DeleteAccountResponse {
  success: boolean;
  message: string;
  deletionLogId: string;
  deletedAt: string;
}

export function useDeleteAccount(): UseMutationResult<DeleteAccountResponse, Error, DeleteAccountRequest> {
  return useMutation({
    mutationFn: (data: DeleteAccountRequest) =>
      httpDelete<DeleteAccountResponse>("/users/me", { data }),
  });
}

interface AdminDeleteUserParams {
  userId: string;
  reason: string;
  adminNotes?: string;
}

export function useAdminDeleteUser(): UseMutationResult<DeleteAccountResponse, Error, AdminDeleteUserParams> {
  return useMutation({
    mutationFn: ({ userId, reason, adminNotes }: AdminDeleteUserParams) =>
      httpDelete<DeleteAccountResponse>(`/users/admin/${userId}`, {
        data: { reason, adminNotes }
      }),
  });
}

// Identity Verification types and hooks
interface VerificationSessionResponse {
  verificationSessionId: string;
  clientSecret: string;
  url: string;
  status: string;
}

interface CreateVerificationSessionRequest {
  returnUrl?: string;
}

interface VerificationSessionStatusResponse {
  sessionId: string;
  status: string;
  verifiedAt?: string;
  lastError?: string;
}

/**
 * Create identity verification session mutation hook
 */
export function useCreateVerificationSession(): UseMutationResult<
  VerificationSessionResponse,
  Error,
  CreateVerificationSessionRequest
> {
  return useMutation({
    mutationFn: (data: CreateVerificationSessionRequest) =>
      httpPost<VerificationSessionResponse>('/users/identity-verification/create-session', data),
  });
}

/**
 * Verify identity session after Stripe redirect (similar to payment verification)
 */
export function useVerifyIdentitySession(): UseMutationResult<
  { message: string; verified: boolean },
  Error,
  { sessionId: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId }: { sessionId: string }) =>
      httpPost<{ message: string; verified: boolean }>('/users/identity-verification/verify-session', {
        sessionId,
      }),

    onSuccess: (data) => {
      // Invalidate user queries to refresh profile data
      queryClient.invalidateQueries({ queryKey: ['users'] });

      if (data.verified) {
        toast.success(data.message || 'Identity verified successfully!');
      } else {
        toast.info(data.message || 'Verification in progress');
      }
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Verification check failed';
      toast.error(errorMessage);
    },
  });
}
