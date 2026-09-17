import { z } from 'zod';

export const updateFamilySchema = z.object({
  name: z.string().min(1, 'Nome deve possuir no mínimo 1 caractere.'),
});

export type UpdateFamilyInput = z.infer<typeof updateFamilySchema>;
