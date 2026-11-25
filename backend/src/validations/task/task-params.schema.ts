import { z } from 'zod';

export const taskFamilyParamsSchema = z.object({
  familyId: z.uuid('familyId deve ser um UUID válido.'),
});

export const taskParamsSchema = taskFamilyParamsSchema.extend({
  taskId: z.uuid('taskId deve ser um UUID válido.'),
});

export type TaskParams = z.infer<typeof taskParamsSchema>;
