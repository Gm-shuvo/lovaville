'use client';

import { httpGet } from '@/lib/api';
import type { UserResponseDto } from '@app/common/client';
import { UseQueryResult, useQuery } from '@tanstack/react-query';

interface SearchUsersParams {
  query: string;
  limit?: number;
  offset?: number;
}

/**
 * Search users hook
 */
export function useUserSearch(
  params: SearchUsersParams,
  enabled = true,
): UseQueryResult<UserResponseDto[], Error> {
  return useQuery({
    queryKey: ['users', 'search', params.query, params.limit, params.offset],
    queryFn: () => {
      const searchParams = new URLSearchParams({
        query: params.query,
        ...(params.limit && { limit: params.limit.toString() }),
        ...(params.offset && { offset: params.offset.toString() }),
      });

      return httpGet<UserResponseDto[]>(`/users/search?${searchParams.toString()}`);
    },
    enabled: enabled && params.query.length >= 2, // Only search when query is at least 2 characters
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 2 * 60 * 1000, // 2 minutes
  });
}

export default useUserSearch;
