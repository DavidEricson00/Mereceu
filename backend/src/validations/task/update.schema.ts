import { z } from 'zod';

import { taskCategorySchema } from '@/validations/shared/enums.schema.js';
import {
  booleanFromForm,
  nullableDateFromForm,
  nullableDescriptionFromForm,
  TASK_POINTS_MAX,
} from '@/validations/task/create.schema.js';

export const updateTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Título é obrigatório.')
    .max(100, 'Título deve possuir no máximo 100 caracteres.')
    .optional(),
  description: nullableDescriptionFromForm.optional(),
  category: taskCategorySchema.optional(),
  points: z.coerce
    .number()
    .int('Pontos deve ser um número inteiro.')
    .min(1, 'Pontos deve ser no mínimo 1.')
    .max(TASK_POINTS_MAX, `Pontos deve ser no máximo ${TASK_POINTS_MAX}.`)
    .optional(),
  dueDate: nullableDateFromForm.optional(),
  requiredProof: booleanFromForm.optional(),
  removeImage: booleanFromForm.optional(),
});

export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
