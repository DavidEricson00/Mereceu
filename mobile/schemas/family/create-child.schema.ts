
import { z } from 'zod';

export const createChildSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nome deve possuir no mínimo 2 caracteres.')
    .max(100, 'Nome deve possuir no máximo 100 caracteres.'),

  username: z
    .string()
    .trim()
    .min(3, 'Username deve possuir no mínimo 3 caracteres.')
    .max(30, 'Username deve possuir no máximo 30 caracteres.')
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'Username deve conter apenas letras, números e "_".',
    ),

  recoveryEmail: z
    .string()
    .trim()
    .email('Email de recuperação inválido.'),

  photoUrl: z.string().url('URL da foto inválida.').optional(),
});

export type CreateChildInput = z.infer<typeof createChildSchema>;
