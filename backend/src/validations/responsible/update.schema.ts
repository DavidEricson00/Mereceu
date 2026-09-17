import { z } from 'zod';

export const updateResponsibleSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Nome deve possuir no mínimo 2 caracteres.')
      .max(100, 'Nome deve possuir no máximo 100 caracteres.')
      .optional(),

    email: z
      .string()
      .trim()
      .email('Email inválido.')
      .optional(),

  })
  .refine(
    (data) => Object.keys(data).length > 0,
    'Informe pelo menos um campo para atualizar.',
  );

export type UpdateResponsibleInput = z.infer<typeof updateResponsibleSchema>;
