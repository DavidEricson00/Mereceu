import { z } from 'zod';

export const joinFamilySchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .min(1, 'Código do convite é obrigatório.')
    .max(30, 'Código do convite inválido.'),
});

export type JoinFamilyInput = z.infer<typeof joinFamilySchema>;
