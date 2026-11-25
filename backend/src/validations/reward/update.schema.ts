import { z } from 'zod';

import {
  booleanField,
  costPointsField,
  descriptionField,
  nameField,
  redemptionLimitField,
  typeField,
} from './fields.js';

export const updateRewardSchema = z.object({
  name: nameField.optional(),
  description: descriptionField,
  type: typeField.optional(),
  costPoints: costPointsField.optional(),
  redemptionLimit: redemptionLimitField,
  active: booleanField.optional(),
  removeImage: booleanField.optional(),
});

export type UpdateRewardInput = z.infer<typeof updateRewardSchema>;
