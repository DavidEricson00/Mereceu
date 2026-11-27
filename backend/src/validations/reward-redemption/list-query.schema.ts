import { z } from 'zod';

export const listRedemptionsQuerySchema = z.object({
  status: z
    .enum(['PENDENTE', 'APROVADO', 'RECUSADO'], {
      error: 'status deve ser PENDENTE, APROVADO ou RECUSADO.',
    })
    .optional(),
  childId: z.uuid('childId deve ser um UUID válido.').optional(),
});

export type ListRedemptionsQuery = z.infer<typeof listRedemptionsQuerySchema>;
