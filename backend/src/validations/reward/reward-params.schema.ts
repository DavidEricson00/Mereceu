import { z } from 'zod';

export const rewardFamilyParamsSchema = z.object({
  familyId: z.uuid('familyId deve ser um UUID válido.'),
});

export const rewardParamsSchema = rewardFamilyParamsSchema.extend({
  rewardId: z.uuid('rewardId deve ser um UUID válido.'),
});
