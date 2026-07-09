import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpDelete, httpGet, httpPost} from '@/lib/api';

interface CreateRatingDto {
  ratedUserId: string;
  score: number;
  comment?: string;
}

interface RatingResponseDto {
  id: string;
  ratedUserId: string;
  raterUserId: string;
  score: number;
  comment?: string;
  createdAt: Date;
  raterNickname?: string;
  raterProfilePictureUrl?: string;
}

interface UserRatingsResponseDto {
  ratings: RatingResponseDto[];
  total: number;
  averageScore?: number;
}

const RATING_ROUTES = {
  createRating: '/ratings',
  getUserRatings: (userId: string) => `/ratings/user/${userId}`,
  deleteRating: (ratingId: string) => `/ratings/${ratingId}`,
  hasUserRated: (ratedUserId: string) => `/ratings/check/${ratedUserId}`,
};

export const useUserRatings = (userId?: string) => {
  return useQuery({
    queryKey: ['ratings', userId],
    queryFn: () => httpGet<UserRatingsResponseDto>(RATING_ROUTES.getUserRatings(userId || '')),
    enabled: !!userId,
    staleTime: 2 * 60 * 1000,
  });
};

export const useCreateRating = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateRatingDto) => httpPost<RatingResponseDto>(RATING_ROUTES.createRating, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ratings'] });
    },
  });
};

export const useDeleteRating = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ratingId: string) => httpDelete<{ success: boolean }>(RATING_ROUTES.deleteRating(ratingId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ratings'] });
    },
  });
};

export const useHasUserRated = (ratedUserId?: string) => {
  return useQuery({
    queryKey: ['hasRated', ratedUserId],
    queryFn: () => httpGet<{ hasRated: boolean }>(RATING_ROUTES.hasUserRated(ratedUserId || '')),
    enabled: !!ratedUserId,
    staleTime: 1 * 60 * 1000,
  });
};
