import { z } from 'zod';

import { rewardRedemptionStatusSchema } from './reward-redemption-enums.schema';

export const rewardRedemptionQuerySchema = z.object({
  status: rewardRedemptionStatusSchema.optional(),
  childId: z.uuid().optional(),
});

export type RewardRedemptionQuery = z.infer<
  typeof rewardRedemptionQuerySchema
>;