export const profileRoutes = {
  createProfile: '/profiles',
  getMyProfile: '/profiles/me',
  updateMyProfile: '/profiles/me',
  deleteMyProfile: '/profiles/me',
  getProfileByUserId: (userId: string) => `/profiles/user/${userId}`,
} as const;

export const PROFILE_ROUTES = profileRoutes;
