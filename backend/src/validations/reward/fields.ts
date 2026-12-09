import { z } from 'zod';

import {
  COST_POINTS_MAX,
  DESCRIPTION_MAX,
  NAME_MAX,
  REDEMPTION_LIMIT_MAX,
  REWARD_TYPES,
} from '@/constants/reward.js';

const emptyToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;

export const nameField = z
  .string({ error: 'Nome é obrigatório.' })
  .trim()
  .min(2, 'O nome deve ter pelo menos 2 caracteres.')
  .max(NAME_MAX, `O nome deve ter no máximo ${NAME_MAX} caracteres.`);

export const descriptionField = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(
      DESCRIPTION_MAX,
      `A descrição deve ter no máximo ${DESCRIPTION_MAX} caracteres.`,
    )
    .nullable()
    .optional(),
);

export const typeField = z.enum(REWARD_TYPES, {
  error: 'Tipo de recompensa inválido.',
});

export const costPointsField = z.coerce
  .number({ error: 'Custo em pontos deve ser um número.' })
  .int('Custo em pontos deve ser um número inteiro.')
  .min(1, 'Custo em pontos deve ser no mínimo 1.')
  .max(
    COST_POINTS_MAX,
    `Custo em pontos deve ser no máximo ${COST_POINTS_MAX}.`,
  );

export const redemptionLimitField = z.preprocess(
  emptyToNull,
  z.coerce
    .number({ error: 'Limite de resgates deve ser um número.' })
    .int('Limite de resgates deve ser um número inteiro.')
    .positive('Limite de resgates deve ser maior que zero.')
    .max(
      REDEMPTION_LIMIT_MAX,
      `Limite de resgates deve ser no máximo ${REDEMPTION_LIMIT_MAX}.`,
    )
    .nullable()
    .optional(),
);

export const booleanField = z.union(
  [
    z.boolean(),
    z.enum(['true', 'false']).transform((value) => value === 'true'),
  ],
  { error: 'Valor inválido: use true ou false.' },
);
