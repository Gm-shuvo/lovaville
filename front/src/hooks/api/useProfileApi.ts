'use client';

import { UseMutationResult, UseQueryResult, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { httpDelete, httpGet, httpPost, httpPut } from '@/lib/api';
import { profileUtils } from '@/lib/profile-utils';
import type { InitialProfileFormData, UpdateProfileFormData } from '@/lib/validations/profile';
import type { PendingBioApprovalDto, ProfileResponseDto } from '@app/common/client';
import { PROFILE_ROUTES } from '@app/microservices';

/**
 * Get current user's profile query hook
 */
export function useMyProfile(): UseQueryResult<ProfileResponseDto, Error> {
  return useQuery({
    queryKey: ['profile', 'me'],
    queryFn: () => httpGet<ProfileResponseDto>(PROFILE_ROUTES.getMyProfile),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: (failureCount, error) => {
      // Don't retry on 404 (profile doesn't exist)
      if (error && 'status' in error && error.status === 404) {
        return false;
      }
      return failureCount < 3;
    },
  });
}

/**
 * Get profile by user ID query hook
 */
export function useProfileByUserId(userId: string, enabled = true): UseQueryResult<ProfileResponseDto, Error> {
  return useQuery({
    queryKey: ['profile', 'user', userId],
    queryFn: () => httpGet<ProfileResponseDto>(PROFILE_ROUTES.getProfileByUserId(userId)),
    enabled: enabled && !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Create initial profile mutation hook
 */
export function useCreateProfile(): UseMutationResult<ProfileResponseDto, Error, InitialProfileFormData> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (profileData: InitialProfileFormData) =>
      httpPost<ProfileResponseDto>(PROFILE_ROUTES.createProfile, profileData),

    onSuccess: (data) => {
      // Update the profile cache
      queryClient.setQueryData(['profile', 'me'], data);

      // Invalidate all profile-related queries
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });

      // Invalidate current user to refresh status immediately (ACTIVE after profile creation)
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] });

      // toast.success('Profile created successfully!');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to create profile';
      toast.error(errorMessage);
    },
  });
}

/**
 * Update profile mutation hook
 */
export function useUpdateProfile(): UseMutationResult<ProfileResponseDto, Error, UpdateProfileFormData> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (profileData: UpdateProfileFormData) =>
      httpPut<ProfileResponseDto>(PROFILE_ROUTES.updateMyProfile, profileData),

    onSuccess: (data) => {
      // Update the profile cache
      queryClient.setQueryData(['profile', 'me'], data);

      // Invalidate all profile-related queries
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });

      // Also invalidate current user query since profile changes might affect user data
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] });

      toast.success('Profile updated successfully!');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to update profile';
      toast.error(errorMessage);
    },
  });
}

/**
 * Delete profile mutation hook
 */
export function useDeleteProfile(): UseMutationResult<{ message: string }, Error, void> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => httpDelete<{ message: string }>(PROFILE_ROUTES.deleteMyProfile),

    onSuccess: () => {
      // Clear profile cache
      queryClient.removeQueries({ queryKey: ['profile', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });

      toast.success('Profile deleted successfully');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to delete profile';
      toast.error(errorMessage);
    },
  });
}

/**
 * Check if user has a complete profile
 */
export function useProfileCompletionStatus(options?: { enabled?: boolean }): {
  hasProfile: boolean;
  isProfileComplete: boolean;
  isLoading: boolean;
  profile?: ProfileResponseDto;
  missingRequirements: string[];
  completionPercentage: number;
} {
  const enabled = options?.enabled ?? true;
  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile', 'me'],
    queryFn: () => httpGet<ProfileResponseDto>(PROFILE_ROUTES.getMyProfile),
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: (failureCount, error) => {
      if (error && 'status' in error && error.status === 404) {
        return false;
      }
      return failureCount < 3;
    },
  });

  const hasProfile = !!profile;
  const isProfileComplete = profileUtils.isProfileComplete(profile);
  const missingRequirements = profileUtils.getMissingRequirements(profile);
  const completionPercentage = profileUtils.getCompletionPercentage(profile);

  return {
    hasProfile,
    isProfileComplete,
    isLoading,
    profile,
    missingRequirements,
    completionPercentage,
  };
}

// Combined return type
type UseProfileApiReturn = {
  createProfile: UseMutationResult<ProfileResponseDto, Error, InitialProfileFormData>;
  updateProfile: UseMutationResult<ProfileResponseDto, Error, UpdateProfileFormData>;
  deleteProfile: UseMutationResult<{ message: string }, Error, void>;
  isLoading: boolean;
  isCreateLoading: boolean;
  isUpdateLoading: boolean;
  isDeleteLoading: boolean;
  createProfileData: (variables: InitialProfileFormData) => void;
  updateProfileData: (variables: UpdateProfileFormData) => void;
  deleteProfileData: () => void;
};

/**
 * Combined profile API hook for convenience
 */
export function useProfileApi(): UseProfileApiReturn {
  const createProfile = useCreateProfile();
  const updateProfile = useUpdateProfile();
  const deleteProfile = useDeleteProfile();

  return {
    // Mutations
    createProfile,
    updateProfile,
    deleteProfile,

    // Loading states
    isLoading: createProfile.isPending || updateProfile.isPending || deleteProfile.isPending,
    isCreateLoading: createProfile.isPending,
    isUpdateLoading: updateProfile.isPending,
    isDeleteLoading: deleteProfile.isPending,

    // Actions
    createProfileData: createProfile.mutate,
    updateProfileData: updateProfile.mutate,
    deleteProfileData: deleteProfile.mutate,
  };
}

export default useProfileApi;

export function usePendingBioApprovals(enabled = true): UseQueryResult<PendingBioApprovalDto[], Error> {
  return useQuery({
    queryKey: ['admin', 'bio', 'pending'],
    queryFn: () => httpGet<PendingBioApprovalDto[]>('/profiles/admin/bio/pending'),
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useApproveBio(): UseMutationResult<ProfileResponseDto, Error, string> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) =>
      httpPost<ProfileResponseDto>(`/profiles/admin/bio/approve/${userId}`, {}),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'bio', 'pending'] });
      toast.success('Bio approved successfully');
    },

    onError: (error: Error) => {
      toast.error(error.message || 'Failed to approve bio');
    },
  });
}

export function useRejectBio(): UseMutationResult<ProfileResponseDto, Error, string> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) =>
      httpPost<ProfileResponseDto>(`/profiles/admin/bio/reject/${userId}`, {}),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'bio', 'pending'] });
      toast.success('Bio rejected');
    },

    onError: (error: Error) => {
      toast.error(error.message || 'Failed to reject bio');
    },
  });
}
