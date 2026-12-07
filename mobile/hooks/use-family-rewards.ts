import { useFocusEffect } from 'expo-router';
import {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  subscribeToFamilyUpdates,
} from '@/utils/familyUpdates';

import { ApiError } from '@/errors/ApiError';

import type {
  RewardSummary,
} from '@/schemas/reward/reward-response.schema';

import { getRewards } from '@/services/rewardService';

interface RewardsState {
  familyId: string | undefined;
  includeInactive: boolean;
  rewards: RewardSummary[];
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
}

export function useFamilyRewards(
  familyId: string | undefined,
  includeInactive: boolean,
) {
  const requestIdRef = useRef(0);

  const [state, setState] = useState<RewardsState>({
    familyId,
    includeInactive,
    rewards: [],
    isLoading: true,
    isRefreshing: false,
    errorMessage: null,
  });

  const loadRewards = useCallback(
    async (refreshing = false) => {
      const requestId = ++requestIdRef.current;

      if (!familyId) {
        setState({
          familyId,
          includeInactive,
          rewards: [],
          isLoading: false,
          isRefreshing: false,
          errorMessage: 'Família não identificada.',
        });

        return;
      }

      setState((previous) => {
        const sameContext =
          previous.familyId === familyId &&
          previous.includeInactive === includeInactive;

        return {
          familyId,
          includeInactive,
          rewards: sameContext
            ? previous.rewards
            : [],
          isLoading: !refreshing,
          isRefreshing: refreshing,
          errorMessage: null,
        };
      });

      try {
        const rewards = await getRewards(familyId);

        if (requestId !== requestIdRef.current) {
          return;
        }

        const visibleRewards = includeInactive
          ? rewards
          : rewards.filter((reward) => reward.active);

        setState({
          familyId,
          includeInactive,
          rewards: visibleRewards,
          isLoading: false,
          isRefreshing: false,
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
            'Você não tem permissão para acessar as recompensas desta família.';
        }

        if (apiError.statusCode === 404) {
          errorMessage =
            'Família não encontrada.';
        }

        setState((previous) => ({
          ...previous,
          rewards:
            apiError.statusCode === 403 ||
            apiError.statusCode === 404
              ? []
              : previous.rewards,
          isLoading: false,
          isRefreshing: false,
          errorMessage,
        }));
      }
    },
    [familyId, includeInactive],
  );

  useFocusEffect(
    useCallback(() => {
      void loadRewards();

      const unsubscribe = subscribeToFamilyUpdates(
        (update) => {
          if (
            update.type === 'rewards-changed' &&
            update.familyId === familyId
          ) {
            void loadRewards(true);
          }
        },
      );

      return () => {
        requestIdRef.current += 1;
        unsubscribe();
      };
    }, [loadRewards, familyId]),
  );

  const refresh = useCallback(
    () => loadRewards(true),
    [loadRewards],
  );

  const retry = useCallback(
    () => loadRewards(),
    [loadRewards],
  );

  const sameContext =
    state.familyId === familyId &&
    state.includeInactive === includeInactive;

  return {
    rewards: sameContext ? state.rewards : [],

    isLoading: sameContext
      ? state.isLoading
      : true,

    isRefreshing: sameContext
      ? state.isRefreshing
      : false,

    errorMessage: sameContext
      ? state.errorMessage
      : null,

    refresh,
    retry,
  };
}