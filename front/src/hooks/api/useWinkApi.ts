import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpDelete, httpGet, httpPatch, httpPost } from '@/lib/api';

interface WinkResponseDto {
  id: string;
  fromUserId: string;
  toUserId: string;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  fromUserNickname?: string;
  fromUserProfilePictureUrl?: string;
  toUserNickname?: string;
  toUserProfilePictureUrl?: string;
}

interface WinksListResponseDto {
  winks: WinkResponseDto[];
  total: number;
  unreadCount: number;
}

interface WinkCheckResponseDto {
  exists: boolean;
  wink?: WinkResponseDto;
}

const WINK_ROUTES = {
  sendWink: (toUserId: string) => `/social/winks/${toUserId}`,
  deleteWink: (winkId: string) => `/social/winks/${winkId}`,
  getReceivedWinks: '/social/winks/received',
  getSentWinks: '/social/winks/sent',
  markAsRead: (winkId: string) => `/social/winks/${winkId}/read`,
  checkWinkExists: (targetUserId: string) => `/social/winks/check/${targetUserId}`,
};

export const useSendWink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (toUserId: string) => httpPost<WinkResponseDto>(WINK_ROUTES.sendWink(toUserId), {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['winks'] });
      queryClient.invalidateQueries({ queryKey: ['wink-check'] });
    },
  });
};

export const useDeleteWink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (winkId: string) => httpDelete<{ success: boolean }>(WINK_ROUTES.deleteWink(winkId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['winks'] });
      queryClient.invalidateQueries({ queryKey: ['wink-check'] });
    },
  });
};

export const useReceivedWinks = () => {
  return useQuery({
    queryKey: ['winks', 'received'],
    queryFn: () => httpGet<WinksListResponseDto>(WINK_ROUTES.getReceivedWinks),
    staleTime: 1 * 60 * 1000,
  });
};

export const useSentWinks = () => {
  return useQuery({
    queryKey: ['winks', 'sent'],
    queryFn: () => httpGet<WinksListResponseDto>(WINK_ROUTES.getSentWinks),
    staleTime: 1 * 60 * 1000,
  });
};

export const useMarkWinkAsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (winkId: string) => httpPatch<WinkResponseDto>(WINK_ROUTES.markAsRead(winkId), {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['winks'] });
    },
  });
};

export const useCheckWinkExists = (targetUserId?: string) => {
  return useQuery({
    queryKey: ['wink-check', targetUserId],
    queryFn: () => httpGet<WinkCheckResponseDto>(WINK_ROUTES.checkWinkExists(targetUserId || '')),
    enabled: !!targetUserId,
    staleTime: 30 * 1000,
  });
};
