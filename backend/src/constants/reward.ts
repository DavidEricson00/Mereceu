// src/constants/reward.ts
export const REWARD_TYPES = {
  ITEM: 'ITEM',
  PRIVILEGIO: 'PRIVILEGIO',
  DINHEIRO: 'DINHEIRO',
  PASSEIO: 'PASSEIO',
  TEMPO_TELA: 'TEMPO_TELA',
  OUTRO: 'OUTRO',
} as const;

export type RewardType = (typeof REWARD_TYPES)[keyof typeof REWARD_TYPES];

export const NAME_MAX = 100;
export const DESCRIPTION_MAX = 500;
export const COST_POINTS_MAX = 100_000;
export const REDEMPTION_LIMIT_MAX = 100_000;
