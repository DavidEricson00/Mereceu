import { z } from 'zod';

export const familyChildParamsSchema = z.object({
  familyId: z.string().uuid('ID da família inválido.'),
  childId: z.string().uuid('ID da criança inválido.'),
});

export type FamilyChildParams = z.infer<
  typeof familyChildParamsSchema
>;
