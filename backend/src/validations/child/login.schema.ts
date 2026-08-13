import { LOGIN_CODE_LENGTH } from '@constants/auth.js';
import { z } from 'zod';

export const loginChildSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username deve possuir no mínimo 3 caracteres.')
    .max(30, 'Username deve possuir no máximo 30 caracteres.'),

  loginCode: z
    .string()
    .trim()
    .length(
      LOGIN_CODE_LENGTH,
      `Código de acesso deve possuir ${LOGIN_CODE_LENGTH} caracteres.`,
    ),
});

export type LoginChildInput = z.infer<typeof loginChildSchema>;
