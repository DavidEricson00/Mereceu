import { z } from 'zod';

import { taskCompletionStatusSchema } from '@/validations/shared/enums.schema.js';

export const listTaskCompletionsQuerySchema = z.object({
  status: taskCompletionStatusSchema.optional(),
  childId: z.uuid('childId deve ser um UUID válido.').optional(),
  taskId: z.uuid('taskId deve ser um UUID válido.').optional(),
});

export type ListTaskCompletionsQuery = z.infer<
  typeof listTaskCompletionsQuerySchema
>;
