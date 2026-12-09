import { z } from 'zod';

import { createRewardSchema } from './create-reward.schema';

export const updateRewardSchema = createRewardSchema
  .partial()
  .extend({
    removeImage: z.literal(true).optional(),
  });

export type UpdateRewardInput = z.infer<
  typeof updateRewardSchema
>;