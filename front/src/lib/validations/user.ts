import { z } from 'zod';

/**
 * Update user validation schema
 * For updating user basic information (nickname)
 */
export const updateUserSchema = z.object({
  nickname: z
    .string()
    .min(2, 'Nickname must be at least 2 characters long')
    .max(50, 'Nickname must be less than 50 characters')
    .optional(),
});

// Type exports
export type UpdateUserFormData = z.infer<typeof updateUserSchema>;
