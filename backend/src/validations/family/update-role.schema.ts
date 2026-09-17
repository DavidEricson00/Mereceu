import { z } from 'zod';

export const updateRoleSchema = z.object({
  newRole: z.enum([
    'ADMINISTRADOR',
    'RESPONSAVEL',
  ]),
});

export type UpdateRoleInput = z.infer<
  typeof updateRoleSchema
>;
