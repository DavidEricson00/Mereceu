import { z } from 'zod';

import { rewardRedemptionStatusSchema } from './reward-redemption-enums.schema';

export const rewardRedemptionChildSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  photoUrl: z.string().nullable(),
});

export const rewardRedemptionResponseSchema = z.object({
  id: z.uuid(),
  familyId: z.uuid(),
  rewardId: z.uuid().nullable(),
  rewardName: z.string(),
  costPoints: z.number().int(),
  status: rewardRedemptionStatusSchema,
  approvedById: z.uuid().nullable(),
  createdAt: z.coerce.date(),
  approvedAt: z.coerce.date().nullable(),
  child: rewardRedemptionChildSchema,
});

export const rewardRedemptionListResponseSchema = z.array(
  rewardRedemptionResponseSchema,
);

export type RewardRedemptionChild = z.infer<
  typeof rewardRedemptionChildSchema
>;

export type RewardRedemptionResponse = z.infer<
  typeof rewardRedemptionResponseSchema
>;