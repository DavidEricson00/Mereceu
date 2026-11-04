import { z } from 'zod';

import { familyRoleSchema } from '@/schemas/family/family-response.schema';

export const familyChildResponseSchema = z.object({
  id: z.string().uuid(),
  childId: z.string().uuid(),
  points: z.number().int(),
  createdAt: z.coerce.date(),
  child: z.object({
    id: z.string().uuid(),
    name: z.string(),
    username: z.string(),
    photoUrl: z.string().nullable(),
  }),
});

export const familyResponsibleResponseSchema = z.object({
  id: z.string().uuid(),
  responsibleId: z.string().uuid(),
  role: familyRoleSchema,
  createdAt: z.coerce.date(),
  responsible: z.object({
    id: z.string().uuid(),
    name: z.string(),
    photoUrl: z.string().nullable(),
  }),
});

export const familyTaskResponseSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  category: z.enum([
    'LEITURA',
    'LIMPEZA',
    'ORGANIZACAO',
    'ESTUDO',
    'ATIVIDADE_FISICA',
    'BANHO',
    'HIGIENE',
    'ALIMENTACAO',
    'COMPORTAMENTO',
    'RESPONSABILIDADE',
    'AJUDA_DOMESTICA',
    'PET',
    'OUTRO',
  ]),
  points: z.number().int(),
  dueDate: z.coerce.date().nullable(),
  requiredProof: z.boolean(),
  status: z.enum([
    'PENDENTE',
    'EM_ANDAMENTO',
    'EM_ANALISE',
    'APROVADA',
    'RECUSADA',
  ]),
  createdAt: z.coerce.date(),
});

export const familyRewardResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  type: z.enum([
    'ITEM',
    'PRIVILEGIO',
    'DINHEIRO',
    'PASSEIO',
    'TEMPO_TELA',
    'OUTRO',
  ]),
  costPoints: z.number().int(),
  redemptionLimit: z.number().int().nullable(),
  redeemedQuantity: z.number().int(),
  imageUrl: z.string().nullable(),
  active: z.boolean(),
  createdAt: z.coerce.date(),
});

const familyDetailsBaseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  createdAt: z.coerce.date(),
  children: z.array(familyChildResponseSchema),
  responsibles: z.array(familyResponsibleResponseSchema),
  tasks: z.array(familyTaskResponseSchema),
  rewards: z.array(familyRewardResponseSchema),
});

export const familyDetailsPublicSchema = familyDetailsBaseSchema;

export const familyDetailsAdminSchema = familyDetailsBaseSchema.extend({
  inviteCode: z.string(),
});

export const familyDetailsResponseSchema = z.union([
  familyDetailsAdminSchema,
  familyDetailsPublicSchema,
]);

export const updateFamilySchema = z.object({
  name: z.string().min(1, 'Nome deve possuir no mínimo 1 caractere.'),
});

export const updateFamilyRoleSchema = z.object({
  newRole: familyRoleSchema,
});

export const addFamilyChildSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username deve possuir no mínimo 3 caracteres.')
    .max(30, 'Username deve possuir no máximo 30 caracteres.'),
});

export const familyResponsibleRoleResponseSchema = z.object({
  id: z.string().uuid(),
  familyId: z.string().uuid(),
  responsibleId: z.string().uuid(),
  role: familyRoleSchema,
  createdAt: z.coerce.date(),
});

export type FamilyDetailsPublic = z.infer<
  typeof familyDetailsPublicSchema
>;

export type FamilyDetailsAdmin = z.infer<
  typeof familyDetailsAdminSchema
>;

export type FamilyDetailsResponse = z.infer<
  typeof familyDetailsResponseSchema
>;

export type FamilyChildResponse = z.infer<
  typeof familyChildResponseSchema
>;

export type FamilyResponsibleResponse = z.infer<
  typeof familyResponsibleResponseSchema
>;

export type UpdateFamilyInput = z.infer<typeof updateFamilySchema>;

export type UpdateFamilyRoleInput = z.infer<
  typeof updateFamilyRoleSchema
>;

export type AddFamilyChildInput = z.infer<typeof addFamilyChildSchema>;

export type FamilyResponsibleRoleResponse = z.infer<
  typeof familyResponsibleRoleResponseSchema
>;