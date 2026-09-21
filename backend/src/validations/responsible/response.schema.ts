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

export const administratorFamilySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  createdAt: z.coerce.date(),
});

export type AdministratorFamily = z.infer<
  typeof administratorFamilySchema
>;

export type ResponsiblePublic = z.infer<typeof responsiblePublicSchema>;

export type LoginResponsibleResponse = z.infer<
  typeof loginResponsibleResponseSchema
>;
