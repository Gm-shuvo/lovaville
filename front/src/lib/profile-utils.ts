import type { ProfileResponseDto } from '@app/common/client';

/**
 * Centralized profile completion logic
 */
export const profileUtils = {
  /**
   * Check if a profile is complete based on our requirements
   */
  isProfileComplete: (profile: ProfileResponseDto | null | undefined): boolean => {
    if (!profile) return false;

    return !!(
      profile.bio &&
      profile.location &&
      profile.bio.length >= 10
    );
  },

  /**
   * Get profile completion requirements
   */
  getCompletionRequirements: () => ({
    bio: { required: true, minLength: 10 },
    location: { required: true },
  }),

  /**
   * Get missing profile requirements
   */
  getMissingRequirements: (profile: ProfileResponseDto | null | undefined): string[] => {
    if (!profile) return ['Profile does not exist'];

    const missing: string[] = [];

    if (!profile.bio) {
      missing.push('Bio is required');
    } else if (profile.bio.length < 10) {
      missing.push('Bio must be at least 10 characters long');
    }

    if (!profile.location) {
      missing.push('Location is required');
    }

    return missing;
  },

  /**
   * Calculate profile completion percentage
   */
  getCompletionPercentage: (profile: ProfileResponseDto | null | undefined): number => {
    if (!profile) return 0;

    let completed = 0;
    const total = 2; // bio and location

    if (profile.bio && profile.bio.length >= 10) completed++;
    if (profile.location) completed++;

    return Math.round((completed / total) * 100);
  },
};

export default profileUtils;
