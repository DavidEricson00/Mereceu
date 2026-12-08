import { z } from 'zod';

import {
  taskCompletionStatusSchema,
} from './task-completion-enums.schema';

export const taskCompletionQuerySchema = z.object({
  status: taskCompletionStatusSchema.optional(),
  childId: z.string().uuid().optional(),
  taskId: z.string().uuid().optional(),
});

export type TaskCompletionQuery = z.infer<
  typeof taskCompletionQuerySchema
>;