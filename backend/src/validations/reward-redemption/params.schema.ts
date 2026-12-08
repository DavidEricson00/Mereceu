import { z } from 'zod';

export const redemptionFamilyParamsSchema = z.object({
  familyId: z.uuid('familyId deve ser um UUID válido.'),
});

export const requestRedemptionParamsSchema =
  redemptionFamilyParamsSchema.extend({
    rewardId: z.uuid('rewardId deve ser um UUID válido.'),
  });

export const redemptionParamsSchema = redemptionFamilyParamsSchema.extend({
  redemptionId: z.uuid('redemptionId deve ser um UUID válido.'),
});
