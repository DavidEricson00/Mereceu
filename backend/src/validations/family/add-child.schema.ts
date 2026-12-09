import { z } from 'zod';

export const addChildFamilySchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username deve possuir no mínimo 3 caracteres.')
    .max(30, 'Username deve possuir no máximo 30 caracteres.'),
});

export type AddChildFamilyInput = z.infer<typeof addChildFamilySchema>;
