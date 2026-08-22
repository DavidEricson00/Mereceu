import { z } from 'zod';

export const loginChildSchema = z.object({
  username: z.string().trim().min(3, 'Usuário deve possuir no mínimo 3 caracteres.').max(30),
  loginCode: z.string().trim().length(8, 'Código de acesso deve possuir 8 caracteres.'),
});

export type LoginChildInput = z.infer<typeof loginChildSchema>;

