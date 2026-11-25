import { z } from 'zod';

import {
  taskCategorySchema,
  taskStatusSchema,
} from '@/validations/shared/enums.schema.js';
import {
  booleanFromForm,
  nullableDateFromForm,
} from '@/validations/task/create.schema.js';

export const updateTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Título é obrigatório.')
    .max(100, 'Título deve possuir no máximo 100 caracteres.')
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, 'Descrição deve possuir no máximo 500 caracteres.')
    .nullable()
    .optional(),
  category: taskCategorySchema.optional(),
  points: z.coerce
    .number()
    .int('Pontos deve ser um número inteiro.')
    .min(1, 'Pontos deve ser no mínimo 1.')
    .optional(),
  dueDate: nullableDateFromForm.optional(),
  requiredProof: booleanFromForm.optional(),
  status: taskStatusSchema.optional(),
  libraryImageId: z
    .string()
    .uuid('Imagem da biblioteca inválida.')
    .nullable()
    .optional(),
  removeImage: booleanFromForm.optional(),
});

export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
