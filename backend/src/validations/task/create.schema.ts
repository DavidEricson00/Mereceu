import { z } from 'zod';

import { taskCategorySchema } from '@/validations/shared/enums.schema.js';

export const booleanFromForm = z.preprocess((value) => {
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }

  return value;
}, z.boolean());

export const nullableDateFromForm = z.preprocess(
  (value) => (value === '' || value === null ? null : value),
  z.coerce.date().nullable(),
);

export const createTaskSchema = z.object({
  familyId: z.string().uuid('Família inválida.'),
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
  points: z.coerce
    .number()
    .int('Pontos deve ser um número inteiro.')
    .min(1, 'Pontos deve ser no mínimo 1.'),
  dueDate: nullableDateFromForm.optional(),
  requiredProof: booleanFromForm.optional(),
  libraryImageId: z.string().uuid('Imagem da biblioteca inválida.').optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
