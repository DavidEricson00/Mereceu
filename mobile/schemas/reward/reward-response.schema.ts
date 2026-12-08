import { z } from 'zod';

import {
  familyRewardResponseSchema,
} from '@/schemas/family/family-management.schema';

export const rewardSummarySchema =
  familyRewardResponseSchema;

export const rewardResponseSchema =
  rewardSummarySchema.extend({
    familyId: z.string().uuid(),
  });

export type RewardSummary = z.infer<
  typeof rewardSummarySchema
>;

export type RewardResponse = z.infer<
  typeof rewardResponseSchema
>;