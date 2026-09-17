import { z } from 'zod';

export const createFamilySchema = z.object({
  name: z.string().min(1, 'Nome da família é obrigatório.'),
});

export const joinFamilySchema = z.object({
  inviteCode: z
    .string()
    .length(6, 'Código de convite deve ter 6 caracteres.')
    .regex(/^[A-Za-z0-9]+$/, 'Código de convite deve ser alfanumérico.'),
});

export const addChildToFamilySchema = z.object({
  childId: z.string().uuid('childId deve ser um UUID válido.'),
});

export const updateChildSchema = z
  .object({
    name: z.string().min(1).optional(),
    photoUrl: z.string().url().optional(),
  })
  .refine((data) => data.name !== undefined || data.photoUrl !== undefined, {
    message: 'Envie pelo menos um campo para atualizar.',
  });
