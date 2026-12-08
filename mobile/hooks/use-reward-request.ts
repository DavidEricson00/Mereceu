import { useState } from 'react';

import { useCelebration, useToast } from '@/components/ui';
import { useRewardRedemptionActions } from '@/hooks/use-reward-redemption-actions';
import type { RewardSummary } from '@/schemas/reward/reward-response.schema';
import { getRedemptionBlockedReason } from '@/utils/rewardRedemption';
import {
  getRewardRedemptionErrorMessage,
  shouldRefreshAfterRedemptionError,
} from '@/utils/rewardRedemptionErrors';

interface RewardRequestOptions {
  familyId: string | undefined;
  canRedeem: boolean;
  points: number | null;
  isLoadingPoints: boolean;
  onRefresh: () => Promise<void>;
}

export function useRewardRequest({
  familyId,
  canRedeem,
  points,
  isLoadingPoints,
  onRefresh,
}: RewardRequestOptions) {
  const toast = useToast();
  const celebration = useCelebration();
  const actions = useRewardRedemptionActions();

  const [pendingReward, setPendingReward] = useState<RewardSummary | null>(
    null,
  );

  function getBlockedReason(reward: RewardSummary): string | null {
    if (!canRedeem) {
      return 'Permissão de resgate indisponível.';
    }

    if (!familyId) {
      return 'Família não identificada.';
    }

    if (isLoadingPoints) {
      return 'Consultando saldo disponível...';
    }

    return getRedemptionBlockedReason(reward, points);
  }

  async function executeRequest(reward: RewardSummary) {
    if (
      !familyId ||
      actions.isProcessing ||
      getBlockedReason(reward) !== null
    ) {
      return;
    }

    try {
      const result = await actions.request(
        familyId,
        reward.id,
        async () => {
          await onRefresh();
        },
      );

      if (!result) {
        return;
      }

      setPendingReward(null);

      celebration.celebrate({
        title: 'Resgate solicitado!',
        subtitle: `Pedido de "${reward.name}" enviado. Acompanhe o resultado em Aprovações.`,
      });
    } catch (error) {
      if (shouldRefreshAfterRedemptionError(error)) {
        await onRefresh();
      }

      setPendingReward(null);
      toast.error(getRewardRedemptionErrorMessage(error, 'request'));
    }
  }

  function confirmRequest(reward: RewardSummary) {
    if (
      pendingReward !== null ||
      actions.isProcessing ||
      getBlockedReason(reward) !== null
    ) {
      return;
    }

    setPendingReward(reward);
  }

  function cancelPendingRequest() {
    if (!actions.isProcessing) {
      setPendingReward(null);
    }
  }

  function submitPendingRequest() {
    if (pendingReward) {
      void executeRequest(pendingReward);
    }
  }

  return {
    getBlockedReason,
    confirmRequest,
    pendingReward,
    cancelPendingRequest,
    submitPendingRequest,
    isProcessing: actions.isProcessing,
    processingRewardId: actions.processing?.targetId ?? null,
  };
}
