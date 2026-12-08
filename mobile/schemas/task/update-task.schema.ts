
import { z } from 'zod';

import { createTaskSchema } from './create-task.schema';

export const updateTaskSchema = createTaskSchema
  .partial()
  .extend({
    removeImage: z.literal(true).optional(),
  });

export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
