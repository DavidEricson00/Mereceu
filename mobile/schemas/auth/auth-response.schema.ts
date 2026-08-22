import { z } from 'zod';

import { responsibleSchema } from '@/schemas/responsible.schema';
import { childPublicSchema } from '@/schemas/child.schema';

export const registerResponsibleResponseSchema = responsibleSchema;

export const loginResponsibleResponseSchema = z.object({
  accessToken: z.string(),
  user: responsibleSchema,
});

export const loginChildResponseSchema = z.object({
  accessToken: z.string(),
  user: childPublicSchema,
});

export type LoginResponsibleResponse = z.infer<typeof loginResponsibleResponseSchema>;
export type LoginChildResponse = z.infer<typeof loginChildResponseSchema>;
