import { z } from 'zod';

export const childPublicSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string(),
  photoUrl: z.string().url().nullable(),
  createdAt: z.coerce.date(),
  recoveryEmail: z.string().email().optional(),
});

export const childCreatedResponseSchema = childPublicSchema.extend({
  loginCode: z.string(),
  recoveryEmail: z.string().email(),
});

export type ChildPublic = z.infer<typeof childPublicSchema>;
export type ChildCreatedResponse = z.infer<typeof childCreatedResponseSchema>;
