import { z } from 'zod';

export const familyRoleSchema = z.enum([
  'ADMINISTRADOR',
  'RESPONSAVEL',
]);

export const taskCategorySchema = z.enum([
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
]);

export const taskStatusSchema = z.enum([
  'PENDENTE',
  'EM_ANDAMENTO',
  'EM_ANALISE',
  'APROVADA',
  'RECUSADA',
]);

export const rewardTypeSchema = z.enum([
  'ITEM',
  'PRIVILEGIO',
  'DINHEIRO',
  'PASSEIO',
  'TEMPO_TELA',
  'OUTRO',
]);

export const rewardRedemptionStatusSchema = z.enum([
  'PENDENTE',
  'APROVADO',
  'RECUSADO',
]);

export const familyPublicSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  createdAt: z.coerce.date(),
});

export const familySummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  createdAt: z.coerce.date(),
});

export const familySummaryAdminSchema =
  familySummarySchema.extend({
    inviteCode: z.string(),
  });

export const familyCreatedResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  inviteCode: z.string(),
  createdAt: z.coerce.date(),
  role: familyRoleSchema,
});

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
  category: taskCategorySchema,
  points: z.number().int(),
  dueDate: z.coerce.date().nullable(),
  requiredProof: z.boolean(),
  status: taskStatusSchema,
  createdAt: z.coerce.date(),
});

export const familyRewardResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  type: rewardTypeSchema,
  costPoints: z.number().int(),
  redemptionLimit: z.number().int().nullable(),
  redeemedQuantity: z.number().int(),
  imageUrl: z.string().nullable(),
  active: z.boolean(),
  createdAt: z.coerce.date(),
});

export const familyDetailsSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  inviteCode: z.string(),
  createdAt: z.coerce.date(),

  children: z.array(
    familyChildResponseSchema,
  ),

  responsibles: z.array(
    familyResponsibleResponseSchema,
  ),

  tasks: z.array(
    familyTaskResponseSchema,
  ),

  rewards: z.array(
    familyRewardResponseSchema,
  ),
});

export const familyDetailsPublicSchema =
  familyDetailsSchema.omit({
    inviteCode: true,
  });

export const familyResponsibleRoleResponseSchema =
z.object({
  id: z.string().uuid(),
  familyId: z.string().uuid(),
  responsibleId: z.string().uuid(),
  role: familyRoleSchema,
  createdAt: z.coerce.date(),
});

export type FamilyPublic = z.infer<
  typeof familyPublicSchema
>;

export type FamilySummary = z.infer<
  typeof familySummarySchema
>;

export type FamilySummaryAdmin = z.infer<
  typeof familySummaryAdminSchema
>;

export type FamilyCreatedResponse = z.infer<
  typeof familyCreatedResponseSchema
>;

export type FamilyDetails = z.infer<
  typeof familyDetailsSchema
>;

export type FamilyDetailsPublic = z.infer<
  typeof familyDetailsPublicSchema
>;

export type FamilyResponsibleRoleResponse = z.infer<
  typeof familyResponsibleRoleResponseSchema
>;
