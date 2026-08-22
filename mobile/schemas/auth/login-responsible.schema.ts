import { z } from 'zod';

export const loginResponsibleSchema = z.object({
  email: z.string().trim().email('Email inválido.'),

  password: z
    .string()
    .min(6, 'Senha deve possuir no mínimo 6 caracteres.')
    .max(100, 'Senha deve possuir no máximo 100 caracteres.'),
});

export type LoginResponsibleInput = z.infer<typeof loginResponsibleSchema>;
