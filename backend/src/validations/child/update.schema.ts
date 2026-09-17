import { z } from 'zod';

export const updateChildSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Nome deve possuir no mínimo 2 caracteres.')
      .max(100, 'Nome deve possuir no máximo 100 caracteres.')
      .optional(),

    username: z
      .string()
      .trim()
      .min(3, 'Username deve possuir no mínimo 3 caracteres.')
      .max(30, 'Username deve possuir no máximo 30 caracteres.')
      .regex(
        /^[a-zA-Z0-9_]+$/,
        'Username deve conter apenas letras, números e "_".',
      )
      .optional(),

    recoveryEmail: z
      .string()
      .trim()
      .email('Email de recuperação inválido.')
      .optional(),

    photoUrl: z
      .string()
      .url('URL da foto inválida.')
      .nullable()
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    'Informe pelo menos um campo para atualizar.',
  );

export type UpdateChildInput = z.infer<typeof updateChildSchema>;
