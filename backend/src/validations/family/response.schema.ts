import { z } from 'zod';

export const familyRoleSchema = z.enum([
  'ADMINISTRADOR',
  'RESPONSAVEL',
]);

export const familyPublicSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  inviteCode: z.string(),
  createdAt: z.coerce.date(),
});

export const familyCreatedResponseSchema =
  familyPublicSchema.extend({
    role: familyRoleSchema,
  });

export type FamilyPublic = z.infer<typeof familyPublicSchema>;

export type FamilyCreatedResponse = z.infer<
  typeof familyCreatedResponseSchema
>;
