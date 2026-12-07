import { z } from 'zod';

export const rewardTypeSchema = z.enum([
  'ITEM',
  'PRIVILEGIO',
  'DINHEIRO',
  'PASSEIO',
  'TEMPO_TELA',
  'OUTRO',
]);

export type RewardType = z.infer<typeof rewardTypeSchema>;