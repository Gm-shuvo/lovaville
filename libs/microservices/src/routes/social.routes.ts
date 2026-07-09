export const SOCIAL_ROUTES = {
  // ============================================================
  // RELATIONSHIP MANAGEMENT ROUTES
  // ============================================================

  // Friend Request Routes
  sendFriendRequest: '/social/friend-request/:userId',
  acceptFriendRequest: '/social/friend-request/:requestId/accept',
  declineFriendRequest: '/social/friend-request/:requestId/decline',
  cancelFriendRequest: '/social/friend-request/:requestId/cancel',
  getSentFriendRequests: '/social/friend-requests/sent',
  getReceivedFriendRequests: '/social/friend-requests/received',

  // Follow Routes
  followUser: '/social/follow/:userId',
  unfollowUser: '/social/follow/:userId',
  getFollowers: '/social/followers/:userId',
  getFollowing: '/social/following/:userId',

  // Friends Routes
  unfriendUser: '/social/friends/:friendId',
  getFriends: '/social/friends/:userId',
  getMutualFriends: '/social/friends/:userId/mutual/:targetUserId',

  // Relationship Status Routes
  getRelationshipStatus: '/social/relationship/:userId',
  getUserRelationships: '/social/relationships',

  // Social Stats
  getSocialStats: '/social/stats/:userId',

  // Friend Suggestions
  getFriendSuggestions: '/social/suggestions',

  // Bulk Operations
  checkMultipleRelationships: '/social/relationships/bulk',

  // ============================================================
  // SOCIAL CONTENT ROUTES (Posts, Comments, Reactions)
  // ============================================================

  // Post Routes
  posts: '/social/posts', // GET (feed), POST (create)
  postById: '/social/posts/:id', // GET (single), DELETE
  adminPostById: '/social/admin/posts/:id', // DELETE (admin only)
  userPosts: '/social/users/:userId/posts', // GET user's posts
  feed: '/social/feed', // GET personalized feed

  // Post Sharing Routes
  sharePost: '/social/posts/:id/share', // POST (reshare)
  quotePost: '/social/posts/:id/quote', // POST (quote post)

  // Comment Routes
  createComment: '/social/posts/:id/comments', // POST (create comment)
  listComments: '/social/posts/:id/comments', // GET (list comments)
  deleteComment: '/social/comments/:commentId', // DELETE

  // Reaction Routes
  addPostReaction: '/social/posts/:id/reactions', // POST
  removePostReaction: '/social/posts/:id/reactions', // DELETE
  getPostReactions: '/social/posts/:id/reactions', // GET
  addCommentReaction: '/social/comments/:id/reactions', // POST
  removeCommentReaction: '/social/comments/:id/reactions', // DELETE

  // Tag Approval Routes
  approveTag: '/social/posts/:postId/tags/:tagId/approve', // POST
  rejectTag: '/social/posts/:postId/tags/:tagId/reject', // POST
  getPendingTaggedPosts: '/social/posts/pending-tags', // GET

  // Admin videos
  adminVideos: '/admin-videos',
  adminVideoById: '/admin-videos/:id',
  adminVideoPublish: '/admin-videos/:id/publish',
  adminVideoUnpublish: '/admin-videos/:id/unpublish',
  adminVideosPublished: '/admin-videos/published',

  // ============================================================
  // ADVANCED SOCIAL FEATURES (Future)
  // ============================================================

  // Hashtag Routes (Future)
  // trendingHashtags: '/social/hashtags/trending',
  // hashtagPosts: '/social/hashtags/:tag/posts',

  // Search Routes (Future)
  // searchPosts: '/social/search/posts',
  // searchUsers: '/social/search/users',

  // Bookmark Routes (Future)
  // bookmarkPost: '/social/posts/:id/bookmark',
  // getBookmarks: '/social/bookmarks',
} as const;
