import { z } from 'zod';

export const childSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string(),
  photoUrl: z.string().url().nullable(),
  points: z.number().int(),
  createdAt: z.coerce.date(),
});

export type Child = z.infer<typeof childSchema>;
