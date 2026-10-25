import { z } from 'zod';

import {
  taskCategorySchema,
  taskStatusSchema,
} from '@/validations/shared/enums.schema.js';

export const taskPublicSchema = z.object({
  id: z.string().uuid(),
  familyId: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  category: taskCategorySchema,
  points: z.number().int(),
  dueDate: z.coerce.date().nullable(),
  requiredProof: z.boolean(),
  status: taskStatusSchema,
  createdAt: z.coerce.date(),
  imageUrl: z.string().nullable(),
  libraryImage: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
    })
    .nullable(),
});

export type TaskPublic = z.infer<typeof taskPublicSchema>;
