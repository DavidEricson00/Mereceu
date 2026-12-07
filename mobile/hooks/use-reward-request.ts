import {
  useRef,
} from 'react';

import { Alert } from 'react-native';

import {
  getRedemptionBlockedReason,
} from '@/utils/rewardRedemption';

import {
  useRewardRedemptionActions,
} from '@/hooks/use-reward-redemption-actions';

import type {
  RewardSummary,
} from '@/schemas/reward/reward-response.schema';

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
  const actions =
    useRewardRedemptionActions();

  const confirmationRef = useRef(false);

  function getBlockedReason(
    reward: RewardSummary,
    ): string | null {
    if (!canRedeem) {
        return 'Permissão de resgate indisponível.';
    }

    if (!familyId) {
        return 'Família não identificada.';
    }

    if (isLoadingPoints) {
        return 'Consultando saldo disponível...';
    }

    return getRedemptionBlockedReason(
        reward,
        points,
    );
  }

  async function handleRequest(
    reward: RewardSummary,
  ) {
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

      Alert.alert(
        'Resgate solicitado',
        'Sua solicitação foi enviada. Acompanhe o resultado em Meus resgates.',
      );
    } catch (error) {
      if (
        shouldRefreshAfterRedemptionError(
          error,
        )
      ) {
        await onRefresh();
      }

      Alert.alert(
        'Não foi possível solicitar o resgate',
        getRewardRedemptionErrorMessage(
          error,
          'request',
        ),
      );
    }
  }

  function confirmRequest(
    reward: RewardSummary,
  ) {
    if (
      confirmationRef.current ||
      actions.isProcessing ||
      getBlockedReason(reward) !== null
    ) {
      return;
    }

    confirmationRef.current = true;

    Alert.alert(
      'Confirmar resgate',

      `Deseja solicitar "${reward.name}" por ${reward.costPoints} pontos?\n\nOs pontos ficam reservados até o responsável decidir. Se ele recusar, voltam para você.`,

      [
        {
          text: 'Cancelar',
          style: 'cancel',
          onPress: () => {
            confirmationRef.current = false;
          },
        },
        {
          text: 'Resgatar',
          onPress: () => {
            confirmationRef.current = false;
            void handleRequest(reward);
          },
        },
      ],

      {
        cancelable: false,
      },
    );
  }

  return {
    getBlockedReason,
    confirmRequest,
    isProcessing: actions.isProcessing,
    processingRewardId:
      actions.processing?.targetId ?? null,
  };
}