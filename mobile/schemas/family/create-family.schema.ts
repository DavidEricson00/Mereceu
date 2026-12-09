import { z } from 'zod';

export const createFamilySchema = z.object({
  name: z.string().trim().min(1, 'Nome da família é obrigatório.'),
});

export type CreateFamilyInput = z.infer<typeof createFamilySchema>;