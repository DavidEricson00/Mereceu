import { z } from 'zod';

export const registerResponsibleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nome deve possuir no mínimo 2 caracteres.')
    .max(100, 'Nome deve possuir no máximo 100 caracteres.'),

  email: z.string().trim().email('Email inválido.'),

  password: z
    .string()
    .min(6, 'Senha deve possuir no mínimo 6 caracteres.')
    .max(100, 'Senha deve possuir no máximo 100 caracteres.'),

  photoUrl: z.string().url('URL da foto inválida.').optional(),
});

export type RegisterResponsibleInput = z.infer<typeof registerResponsibleSchema>;
