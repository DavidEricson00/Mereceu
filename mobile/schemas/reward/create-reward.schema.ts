import { z } from 'zod';

import { rewardTypeSchema } from './reward-enums.schema';

export const createRewardSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'O nome deve ter pelo menos 2 caracteres.')
    .max(100, 'O nome deve ter no máximo 100 caracteres.'),

  description: z
    .string()
    .trim()
    .max(500, 'A descrição deve ter no máximo 500 caracteres.')
    .nullable()
    .optional(),

  type: rewardTypeSchema,

  costPoints: z
    .number()
    .int('O custo em pontos deve ser um número inteiro.')
    .min(1, 'O custo deve ser de pelo menos 1 ponto.')
    .max(100_000, 'O custo deve ser de no máximo 100.000 pontos.'),

  redemptionLimit: z
    .number()
    .int('O limite de resgates deve ser um número inteiro.')
    .positive('O limite de resgates deve ser maior que zero.')
    .nullable()
    .optional(),

  active: z.boolean(),
});

export type CreateRewardInput = z.infer<
  typeof createRewardSchema
>;