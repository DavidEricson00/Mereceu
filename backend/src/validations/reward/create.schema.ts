import { z } from 'zod';

import {
  booleanField,
  costPointsField,
  descriptionField,
  nameField,
  redemptionLimitField,
  typeField,
} from './fields.js';

export const createRewardSchema = z.object({
  name: nameField,
  description: descriptionField,
  type: typeField,
  costPoints: costPointsField,
  redemptionLimit: redemptionLimitField,
  active: booleanField.default(true),
});

export type CreateRewardInput = z.infer<typeof createRewardSchema>;
