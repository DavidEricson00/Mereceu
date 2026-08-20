import { z } from 'zod';

export const responsibleSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  photoUrl: z.string().url().nullable(),
  createdAt: z.coerce.date(),
});

export type Responsible = z.infer<typeof responsibleSchema>;
