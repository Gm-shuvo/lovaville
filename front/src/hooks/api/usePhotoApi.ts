import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpDelete, httpGet, httpPost } from '@/lib/api';

export enum PhotoAlbumType {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
}

export enum PrivateAlbumAccessStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum AccessDuration {
  HOURS_24 = 'HOURS_24',
  HOURS_48 = 'HOURS_48',
  WEEK_1 = 'WEEK_1',
  MONTH_1 = 'MONTH_1',
  PERMANENT = 'PERMANENT',
}

interface CreatePhotoDto {
  url: string;
  order?: number;
  albumType?: PhotoAlbumType;
}

interface PhotoResponseDto {
  id: string;
  userId: string;
  url: string;
  order: number;
  albumType: PhotoAlbumType;
  createdAt: Date;
  updatedAt: Date;
}

interface UserPhotosResponseDto {
  photos: PhotoResponseDto[];
  total: number;
}

interface RequestPrivateAlbumAccessDto {
  ownerId: string;
  message?: string;
}

interface PrivateAlbumAccessRequestResponseDto {
  id: string;
  requesterId: string;
  ownerId: string;
  status: PrivateAlbumAccessStatus;
  message?: string;
  createdAt: Date;
  respondedAt?: Date;
  requester?: {
    id: string;
    nickname: string;
    slug: string;
    profilePictureUrl?: string;
  };
}

interface PrivateAlbumAccessResponseDto {
  id: string;
  grantedTo: string;
  ownerId: string;
  grantedAt: Date;
  duration: AccessDuration;
  expiresAt?: Date;
  user?: {
    id: string;
    nickname: string;
    slug: string;
    profilePictureUrl?: string;
  };
}

interface CheckAlbumAccessResponseDto {
  canViewPublic: boolean;
  canViewPrivate: boolean;
  hasAccess: boolean;
  reason?: string;
  duration?: AccessDuration;
  expiresAt?: Date;
}

const PHOTO_ROUTES = {
  createPhoto: '/photos',
  getUserPhotos: (userId: string) => `/photos/user/${userId}`,
  deletePhoto: (photoId: string) => `/photos/${photoId}`,
  requestPrivateAccess: '/photos/album/private-access/request',
  respondToRequest: '/photos/album/private-access/respond',
  getAccessRequests: '/photos/album/private-access/requests',
  getGrantedAccesses: '/photos/album/private-access/granted',
  revokeAccess: (accessId: string) => `/photos/album/private-access/${accessId}`,
  checkAccess: (ownerId: string) => `/photos/album/access-check/${ownerId}`,
  getMyRequestStatus: (ownerId: string) => `/photos/album/private-access/my-request/${ownerId}`,
};

export const useUserPhotos = (userId?: string) => {
  return useQuery({
    queryKey: ['photos', userId],
    queryFn: () => httpGet<UserPhotosResponseDto>(PHOTO_ROUTES.getUserPhotos(userId || '')),
    enabled: !!userId,
    staleTime: 2 * 60 * 1000,
  });
};

export const useCreatePhoto = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePhotoDto) => httpPost<PhotoResponseDto>(PHOTO_ROUTES.createPhoto, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['photos'] });
    },
  });
};

export const useDeletePhoto = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (photoId: string) => httpDelete<{ success: boolean }>(PHOTO_ROUTES.deletePhoto(photoId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['photos'] });
    },
  });
};

export const useRequestPrivateAlbumAccess = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: RequestPrivateAlbumAccessDto) =>
      httpPost<PrivateAlbumAccessRequestResponseDto>(PHOTO_ROUTES.requestPrivateAccess, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['album-access'] });
    },
  });
};

export const useRespondToAccessRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { requestId: string; approved: boolean; duration?: AccessDuration }) =>
      httpPost<PrivateAlbumAccessRequestResponseDto>(PHOTO_ROUTES.respondToRequest, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['album-access'] });
      queryClient.invalidateQueries({ queryKey: ['photos'] });
    },
  });
};

export const useAccessRequests = () => {
  return useQuery({
    queryKey: ['album-access', 'requests'],
    queryFn: () => httpGet<PrivateAlbumAccessRequestResponseDto[]>(PHOTO_ROUTES.getAccessRequests),
    staleTime: 30 * 1000,
  });
};

export const useGrantedAccesses = () => {
  return useQuery({
    queryKey: ['album-access', 'granted'],
    queryFn: () => httpGet<PrivateAlbumAccessResponseDto[]>(PHOTO_ROUTES.getGrantedAccesses),
    staleTime: 2 * 60 * 1000,
  });
};

export const useRevokeAccess = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (accessId: string) =>
      httpDelete<{ success: boolean }>(PHOTO_ROUTES.revokeAccess(accessId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['album-access'] });
    },
  });
};

export const useCheckAlbumAccess = (ownerId?: string) => {
  return useQuery({
    queryKey: ['album-access', 'check', ownerId],
    queryFn: () => httpGet<CheckAlbumAccessResponseDto>(PHOTO_ROUTES.checkAccess(ownerId!)),
    enabled: !!ownerId,
    staleTime: 5 * 60 * 1000,
  });
};

export const useMyAccessRequestStatus = (ownerId?: string) => {
  return useQuery({
    queryKey: ['album-access', 'my-request', ownerId],
    queryFn: () => httpGet<PrivateAlbumAccessRequestResponseDto | null>(PHOTO_ROUTES.getMyRequestStatus(ownerId!)),
    enabled: !!ownerId,
    staleTime: 30 * 1000,
  });
};
