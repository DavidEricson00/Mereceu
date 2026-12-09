import { z } from 'zod';

import { AUTH_ROLES } from '@/constants/auth.js';
import { childPublicSchema } from '@/validations/child/response.schema.js';
import { responsiblePublicSchema } from '@/validations/responsible/response.schema.js';

export const meResponseSchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal(AUTH_ROLES.RESPONSIBLE),
    user: responsiblePublicSchema,
  }),
  z.object({
    role: z.literal(AUTH_ROLES.CHILD),
    user: childPublicSchema,
  }),
]);

export type MeResponse = z.infer<typeof meResponseSchema>;
