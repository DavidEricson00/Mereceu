import { z } from 'zod';

export const familyResponsibleParamsSchema = z.object({
  familyId: z.string().uuid('ID da família inválido.'),
  responsibleId: z
    .string()
    .uuid('ID do responsável inválido.'),
});

export type FamilyResponsibleParams = z.infer<
  typeof familyResponsibleParamsSchema
>;
