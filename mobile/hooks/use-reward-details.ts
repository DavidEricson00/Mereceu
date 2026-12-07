import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { ApiError } from '@/errors/ApiError';

import type {
  RewardResponse,
} from '@/schemas/reward/reward-response.schema';

import {
  getRewardById,
} from '@/services/rewardService';

interface RewardDetailsState {
  familyId: string | undefined;
  rewardId: string | undefined;
  reward: RewardResponse | null;
  isLoading: boolean;
  errorMessage: string | null;
}

export function useRewardDetails(
  familyId: string | undefined,
  rewardId: string | undefined,
) {
  const requestIdRef = useRef(0);

  const [state, setState] =
    useState<RewardDetailsState>({
      familyId,
      rewardId,
      reward: null,
      isLoading: Boolean(familyId && rewardId),
      errorMessage: null,
    });

  const loadReward = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!familyId || !rewardId) {
      setState({
        familyId,
        rewardId,
        reward: null,
        isLoading: false,
        errorMessage: null,
      });

      return;
    }

    setState({
      familyId,
      rewardId,
      reward: null,
      isLoading: true,
      errorMessage: null,
    });

    try {
      const reward = await getRewardById(
        familyId,
        rewardId,
      );

      if (requestId !== requestIdRef.current) {
        return;
      }

      setState({
        familyId,
        rewardId,
        reward,
        isLoading: false,
        errorMessage: null,
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      const apiError = ApiError.from(error);

      let errorMessage = apiError.displayMessage;

      if (apiError.statusCode === 403) {
        errorMessage =
          'Você não tem permissão para visualizar esta recompensa.';
      }

      if (apiError.statusCode === 404) {
        errorMessage =
          'Recompensa não encontrada ou indisponível.';
      }

      setState({
        familyId,
        rewardId,
        reward: null,
        isLoading: false,
        errorMessage,
      });
    }
  }, [familyId, rewardId]);

  useEffect(() => {
    void loadReward();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadReward]);

  const refreshImageUrl = useCallback(
    async (): Promise<string | null> => {
      if (!familyId || !rewardId) {
        return null;
      }

      const reward = await getRewardById(
        familyId,
        rewardId,
      );

      return reward.imageUrl;
    },
    [familyId, rewardId],
  );

  const sameContext =
    state.familyId === familyId &&
    state.rewardId === rewardId;

  return {
    reward: sameContext
      ? state.reward
      : null,

    isLoading: sameContext
      ? state.isLoading
      : Boolean(familyId && rewardId),

    errorMessage: sameContext
      ? state.errorMessage
      : null,

    retry: loadReward,
    refreshImageUrl,
  };
}