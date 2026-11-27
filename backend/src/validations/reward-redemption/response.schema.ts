import { z } from 'zod';

export const rewardRedemptionResponseSchema = z.object({
  id: z.uuid(),
  familyId: z.uuid(),
  // null quando a recompensa foi excluída depois do resgate
  rewardId: z.uuid().nullable(),
  rewardName: z.string(),
  costPoints: z.number().int(),
  status: z.enum(['PENDENTE', 'APROVADO', 'RECUSADO']),
  approvedById: z.uuid().nullable(),
  createdAt: z.date(),
  approvedAt: z.date().nullable(),
  child: z.object({
    id: z.uuid(),
    name: z.string(),
    photoUrl: z.string().nullable(),
  }),
});

export const rewardRedemptionListResponseSchema = z.array(
  rewardRedemptionResponseSchema,
);
