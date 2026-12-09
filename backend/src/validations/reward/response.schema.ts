import { z } from 'zod';

import { REWARD_TYPES } from '@/constants/reward.js';

export const rewardResponseSchema = z.object({
  id: z.uuid(),
  familyId: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  type: z.enum(REWARD_TYPES),
  costPoints: z.number().int(),
  redemptionLimit: z.number().int().nullable(),
  redeemedQuantity: z.number().int(),
  imageUrl: z.string().nullable(),
  active: z.boolean(),
  createdAt: z.date(),
});
