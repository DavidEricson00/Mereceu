import { z } from 'zod';

import { responsibleSchema } from '@/schemas/responsible.schema';

export const registerResponsibleResponseSchema = responsibleSchema;

export const loginResponsibleResponseSchema = z.object({
  accessToken: z.string(),
  user: responsibleSchema,
});

export type LoginResponsibleResponse = z.infer<typeof loginResponsibleResponseSchema>;
