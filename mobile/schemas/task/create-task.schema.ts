
import { z } from 'zod';

import { taskCategorySchema } from './task-enums.schema';

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Título é obrigatório.')
    .max(100, 'Título deve possuir no máximo 100 caracteres.'),

  description: z
    .string()
    .trim()
    .max(500, 'Descrição deve possuir no máximo 500 caracteres.')
    .nullable()
    .optional(),

  category: taskCategorySchema,

  points: z
    .number()
    .int('Pontos deve ser um número inteiro.')
    .min(1, 'Pontos deve ser no mínimo 1.')
    .max(100_000, 'Pontos deve ser no máximo 100.000.'),

  dueDate: z
    .iso.datetime({ offset: true })
    .nullable()
    .optional(),

  requiredProof: z.boolean().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
