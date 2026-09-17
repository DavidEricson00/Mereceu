import { z } from 'zod';

export const familyIdParamsSchema = z.object({
  familyId: z.string().uuid('ID da família inválido.'),
});

export type FamilyIdParams = z.infer<typeof familyIdParamsSchema>;
