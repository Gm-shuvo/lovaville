/**
 * Utility functions for displaying user information
 * Handles the new nickname/fullName structure
 */

interface UserLike {
  nickname?: string;
  fullName?: string;
  email?: string;
  id?: string;
}

/**
 * Get the display name for a user
 * Priority: nickname > fullName > email > fallback
 */
export const getUserDisplayName = (
  user: UserLike | null | undefined,
  fallback: string = 'Unknown User'
): string => {
  if (!user) return fallback;
  return user.nickname || user.fullName || user.email || fallback;
};

/**
 * Get initials from user data
 * Tries to get 2 initials from name, falls back to first 2 chars
 */
export const getUserInitials = (
  user: UserLike | null | undefined,
  fallback: string = 'U'
): string => {
  if (!user) return fallback;

  const name = user.nickname || user.fullName || user.email || fallback;
  const parts = name.split(' ').filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }

  return name.substring(0, 2).toUpperCase();
};

/**
 * Get a short display name (first name or nickname)
 */
export const getUserShortName = (
  user: UserLike | null | undefined,
  fallback: string = 'User'
): string => {
  if (!user) return fallback;

  if (user.nickname) {
    return user.nickname;
  }

  if (user.fullName) {
    const parts = user.fullName.split(' ');
    return parts[0] || fallback;
  }

  if (user.email) {
    return user.email.split('@')[0] || fallback;
  }

  return fallback;
};
