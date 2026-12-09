
import { z } from 'zod';

export const updateResponsiblePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(6, 'Senha deve possuir no mínimo 6 caracteres.')
    .max(100, 'Senha deve possuir no máximo 100 caracteres.'),

  newPassword: z
    .string()
    .min(6, 'Senha deve possuir no mínimo 6 caracteres.')
    .max(100, 'Senha deve possuir no máximo 100 caracteres.'),
});

export type UpdateResponsiblePasswordInput = z.infer<
  typeof updateResponsiblePasswordSchema
>;
