import { z } from 'zod';

export const removeChildFamilySchema = z.object({
  childId: z.string().uuid('ID da criança inválido.'),
});

export type RemoveChildFamilyInput = z.infer<typeof removeChildFamilySchema>;
