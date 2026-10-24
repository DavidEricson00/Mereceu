import { z } from 'zod';

export const taskIdParamsSchema = z.object({
  taskId: z.string().uuid('ID da tarefa inválido.'),
});

export type TaskIdParams = z.infer<typeof taskIdParamsSchema>;
