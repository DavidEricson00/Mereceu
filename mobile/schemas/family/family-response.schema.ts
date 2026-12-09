import { z } from 'zod';

export const familyRoleSchema = z.enum([
  'ADMINISTRADOR',
  'RESPONSAVEL',
]);

export const familySummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  createdAt: z.coerce.date(),
});

export const familySummaryAdminSchema = familySummarySchema.extend({
  inviteCode: z.string(),
});

export const familyCreatedResponseSchema = familySummarySchema.extend({
  inviteCode: z.string(),
  role: familyRoleSchema,
});

export type FamilySummary = z.infer<typeof familySummarySchema>;

export type FamilyCreatedResponse = z.infer<
  typeof familyCreatedResponseSchema
>;

export type FamilySummaryAdmin = z.infer<
  typeof familySummaryAdminSchema
>;