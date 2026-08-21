import { z } from 'zod';

export const responsiblePublicSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  photoUrl: z.string().url().nullable(),
  createdAt: z.coerce.date(),
});

export const loginResponsibleResponseSchema = z.object({
  accessToken: z.string(),
  user: responsiblePublicSchema,
});

export type ResponsiblePublic = z.infer<
  typeof responsiblePublicSchema
>;

export type LoginResponsibleResponse = z.infer<
  typeof loginResponsibleResponseSchema
>;
