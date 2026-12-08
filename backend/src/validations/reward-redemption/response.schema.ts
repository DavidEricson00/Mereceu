import { z } from 'zod';

import { rewardRedemptionStatusSchema } from '@/validations/shared/enums.schema.js';

export const rewardRedemptionResponseSchema = z.object({
  id: z.uuid(),
  familyId: z.uuid(),
  // null quando a recompensa foi excluída depois do resgate
  rewardId: z.uuid().nullable(),
  rewardName: z.string(),
  costPoints: z.number().int(),
  status: rewardRedemptionStatusSchema,
  approvedById: z.uuid().nullable(),
  createdAt: z.date(),
  approvedAt: z.date().nullable(),
  child: z.object({
    id: z.uuid(),
    name: z.string(),
    photoUrl: z.string().nullable(),
  }),
});
