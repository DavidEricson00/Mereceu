import { z } from 'zod';

export const rewardRedemptionStatusSchema = z.enum([
  'PENDENTE',
  'APROVADO',
  'RECUSADO',
]);

export type RewardRedemptionStatus = z.infer<
  typeof rewardRedemptionStatusSchema
>;