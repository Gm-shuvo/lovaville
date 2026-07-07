export const USER_ROUTES = {
  createUser: '/users',
  getUserById: '/users/:id',
  getUserBySlug: '/users/slug/:slug',
  updateUser: '/users/:id',
  deleteUser: '/users/:id',
  listUsers: '/users',
  searchUsers: '/users/search',
} as const;
