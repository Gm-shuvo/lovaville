'use client';

import { httpDelete, httpGet, httpPatch, httpPost } from '@/lib/api';
import type {
  AdminVideoListResponseDto,
  AdminVideoResponseDto,
  AdminVideoStatusDto,
  CreateAdminVideoDto,
  PublishAdminVideoDto,
  UpdateAdminVideoDto,
} from '@app/common/client';
import {
  UseMutationResult,
  UseQueryResult,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';

export function useAdminVideos(
  status?: AdminVideoStatusDto,
  enabled = true,
): UseQueryResult<AdminVideoListResponseDto, Error> {
  return useQuery({
    queryKey: ['admin-videos', 'list', status],
    queryFn: () =>
      httpGet<AdminVideoListResponseDto>(
        `/admin-videos${status ? `?status=${status}` : ''}`,
      ),
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useAdminVideo(
  id?: string,
  enabled = true,
): UseQueryResult<AdminVideoResponseDto, Error> {
  return useQuery({
    queryKey: ['admin-videos', 'detail', id],
    queryFn: () => httpGet<AdminVideoResponseDto>(`/admin-videos/${id}`),
    enabled: enabled && !!id,
    staleTime: 30 * 1000,
  });
}

export function usePublishedAdminVideos(limit = 8) {
  return useInfiniteQuery({
    queryKey: ['admin-videos', 'published', limit],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams();
      params.set('limit', String(limit));
      if (pageParam) {
        params.set('cursor', pageParam);
      }
      return httpGet<AdminVideoListResponseDto>(
        `/admin-videos/published?${params.toString()}`,
      );
    },
    getNextPageParam: lastPage =>
      lastPage.hasMore ? lastPage.nextCursor : undefined,
    staleTime: 30 * 1000,
  });
}

export function useCreateAdminVideo(): UseMutationResult<
  AdminVideoResponseDto,
  Error,
  CreateAdminVideoDto
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: dto => httpPost<AdminVideoResponseDto>('/admin-videos', dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-videos'] });
      toast.success('Video saved');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create video');
    },
  });
}

export function useUpdateAdminVideo(): UseMutationResult<
  AdminVideoResponseDto,
  Error,
  { id: string; dto: UpdateAdminVideoDto }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }) =>
      httpPatch<AdminVideoResponseDto>(`/admin-videos/${id}`, dto),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-videos'] });
      queryClient.invalidateQueries({ queryKey: ['admin-videos', 'detail', vars.id] });
      toast.success('Video updated');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update video');
    },
  });
}

export function usePublishAdminVideo(): UseMutationResult<
  AdminVideoResponseDto,
  Error,
  { id: string; dto?: PublishAdminVideoDto }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }) =>
      httpPatch<AdminVideoResponseDto>(`/admin-videos/${id}/publish`, dto ?? {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-videos'] });
      toast.success('Video published');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to publish video');
    },
  });
}

export function useUnpublishAdminVideo(): UseMutationResult<
  AdminVideoResponseDto,
  Error,
  { id: string }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) =>
      httpPatch<AdminVideoResponseDto>(`/admin-videos/${id}/unpublish`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-videos'] });
      toast.success('Video moved to draft');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to unpublish video');
    },
  });
}

export function useDeleteAdminVideo(): UseMutationResult<
  { message: string },
  Error,
  { id: string }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => httpDelete<{ message: string }>(`/admin-videos/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-videos'] });
      toast.success('Video deleted');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete video');
    },
  });
}
