import { z } from 'zod';

/**
 * Send friend request validation schema
 */
export const sendFriendRequestSchema = z.object({
  message: z.string().max(500, 'Message must be less than 500 characters'),
});

export type SendFriendRequestFormData = z.infer<typeof sendFriendRequestSchema>;

/**
 * Friend request action validation schema
 */
export const friendRequestActionSchema = z.object({
  requestId: z.string().uuid('Invalid request ID'),
});

export type FriendRequestActionFormData = z.infer<typeof friendRequestActionSchema>;

/**
 * Search users validation schema
 */
export const searchUsersSchema = z.object({
  query: z
    .string()
    .min(1, 'Search query is required')
    .max(100, 'Search query must be less than 100 characters'),
});

export type SearchUsersFormData = z.infer<typeof searchUsersSchema>;

/**
 * Block user validation schema
 */
export const blockUserSchema = z.object({
  reason: z
    .string()
    .max(500, 'Reason must be less than 500 characters')
    .optional(),
});

export type BlockUserFormData = z.infer<typeof blockUserSchema>;

/**
 * Create post validation schema
 */
export const createPostSchema = z.object({
  content: z
    .string()
    .max(8000, 'Post content must be less than 8000 characters')
    .optional()
    .refine(val => val === undefined || val.trim().length > 0, {
      message: 'Content cannot be empty if provided'
    }),
  visibility: z.enum(['PUBLIC', 'FOLLOWERS', 'FRIENDS', 'PRIVATE'], {
    error: 'Visibility is required',
  }),
  allowComments: z.boolean().optional().default(true),
  hashtags: z
    .array(z.string().max(50, 'Hashtag must be less than 50 characters'))
    .max(50, 'Maximum 50 hashtags allowed')
    .optional(),
  taggedUserIds: z
    .array(z.string().uuid('Invalid user ID'))
    .max(20, 'Maximum 20 users can be tagged')
    .optional(),
  mentionedUserIds: z
    .array(z.string().uuid('Invalid user ID'))
    .max(50, 'Maximum 50 users can be mentioned')
    .optional(),
  media: z
    .array(z.object({
      fileKey: z.string(),
      url: z.string(),
      type: z.enum(['IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT']),
      order: z.number().optional(),
    }))
    .max(10, 'Maximum 10 media items allowed')
    .optional(),
});

export type CreatePostFormData = z.infer<typeof createPostSchema>;

/**
 * Quote post validation schema
 */
export const quotePostSchema = z.object({
  content: z
    .string()
    .min(1, 'Quote content is required')
    .max(8000, 'Quote content must be less than 8000 characters'),
});

export type QuotePostFormData = z.infer<typeof quotePostSchema>;

/**
 * Create comment validation schema
 */
export const createCommentSchema = z.object({
  content: z
    .string()
    .min(1, 'Comment content is required')
    .max(5000, 'Comment must be less than 5000 characters'),
  parentCommentId: z.string().uuid('Invalid comment ID').optional(),
  mentionedUserIds: z
    .array(z.string().uuid('Invalid user ID'))
    .max(50, 'Maximum 50 users can be mentioned')
    .optional(),
});

export type CreateCommentFormData = z.infer<typeof createCommentSchema>;

/**
 * Reaction validation schema
 */
export const reactionSchema = z.object({
  reactionType: z.enum(['LIKE', 'LOVE', 'HAHA', 'WOW', 'SAD', 'ANGRY'], {
    error: 'Reaction type is required',
  }),
});

export type ReactionFormData = z.infer<typeof reactionSchema>;
