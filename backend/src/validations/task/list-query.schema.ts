import { z } from 'zod';

import {
  taskCategorySchema,
  taskStatusSchema,
} from '@/validations/shared/enums.schema.js';

export const listTasksQuerySchema = z.object({
  status: taskStatusSchema.optional(),
  category: taskCategorySchema.optional(),
});

export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
