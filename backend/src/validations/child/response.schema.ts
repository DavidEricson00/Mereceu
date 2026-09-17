import { z } from 'zod';

export const familyPublicSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  inviteCode: z.string(),
  createdAt: z.coerce.date(),
});

export const familyCreatedResponseSchema = familyPublicSchema.extend({
  role: z.enum(['ADMINISTRADOR', 'RESPONSAVEL']),
});

export type FamilyPublic = z.infer<typeof familyPublicSchema>;

export type FamilyCreatedResponse = z.infer<
  typeof familyCreatedResponseSchema
>;
