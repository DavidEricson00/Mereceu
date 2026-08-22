import { z } from 'zod';

import { AUTH_ROLES } from '@/constants/auth';
import { childPublicSchema } from '@/schemas/child.schema';
import { responsibleSchema } from '@/schemas/responsible.schema';

export const meResponseSchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal(AUTH_ROLES.RESPONSIBLE),
    user: responsibleSchema,
  }),
  z.object({
    role: z.literal(AUTH_ROLES.CHILD),
    user: childPublicSchema,
  }),
]);

export type MeResponse = z.infer<typeof meResponseSchema>;
