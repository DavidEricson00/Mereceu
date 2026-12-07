import type {
  RewardSummary,
} from '@/schemas/reward/reward-response.schema';

import { getRemainingRedemptions } from '@/utils/rewardForm';

export function getRedemptionBlockedReason(
  reward: RewardSummary,
  points: number | null,
): string | null {
  if (!reward.active) {
    return 'Esta recompensa não está disponível.';
  }

  const remaining = getRemainingRedemptions(reward);

  if (remaining === 0) {
    return 'O limite de resgates desta recompensa foi atingido.';
  }

  if (points === null) {
    return 'Não foi possível consultar seu saldo de pontos.';
  }

  if (points < reward.costPoints) {
    const missingPoints = reward.costPoints - points;

    return `Saldo insuficiente. Faltam ${missingPoints} ${
      missingPoints === 1 ? 'ponto' : 'pontos'
    }.`;
  }

  return null;
}