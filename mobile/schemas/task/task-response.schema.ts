
import { z } from 'zod';

import {
  taskCategorySchema,
  taskStatusSchema,
} from './task-enums.schema';

export const taskSummarySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  category: taskCategorySchema,
  points: z.number().int(),
  dueDate: z.coerce.date().nullable(),
  requiredProof: z.boolean(),
  status: taskStatusSchema,
  createdAt: z.coerce.date(),
});

export const taskResponseSchema = taskSummarySchema.extend({
  familyId: z.string().uuid(),
  imageUrl: z.string().nullable(),
});

export type TaskSummary = z.infer<typeof taskSummarySchema>;

export type TaskResponse = z.infer<typeof taskResponseSchema>;
