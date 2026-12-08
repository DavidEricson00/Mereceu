import { z } from 'zod';

import { REWARD_REDEMPTION_STATUSES } from '@/constants/enums.js';

export const listRedemptionsQuerySchema = z.object({
  status: z
    .enum(REWARD_REDEMPTION_STATUSES, {
      error: 'status deve ser PENDENTE, APROVADO ou RECUSADO.',
    })
    .optional(),
  childId: z.uuid('childId deve ser um UUID válido.').optional(),
});

export type ListRedemptionsQuery = z.infer<typeof listRedemptionsQuerySchema>;
