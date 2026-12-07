import { useFocusEffect } from 'expo-router';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { ApiError } from '@/errors/ApiError';

import type {
  RewardRedemptionQuery,
} from '@/schemas/reward-redemption/reward-redemption-query.schema';

import type {
  RewardRedemptionResponse,
} from '@/schemas/reward-redemption/reward-redemption-response.schema';

import {
  getRewardRedemptions,
} from '@/services/rewardRedemptionService';

import {
  subscribeToFamilyUpdates,
} from '@/utils/familyUpdates';

interface RedemptionsState {
  key: string;
  redemptions: RewardRedemptionResponse[];
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
}

export function useRewardRedemptions(
  familyId: string | undefined,
  filters: RewardRedemptionQuery = {},
  enabled = true,
) {
  const { status, childId } = filters;

  const key = JSON.stringify([
    familyId,
    status,
    childId,
    enabled,
  ]);

  const requestIdRef = useRef(0);

  const [state, setState] =
    useState<RedemptionsState>({
      key,
      redemptions: [],
      isLoading: enabled,
      isRefreshing: false,
      errorMessage: null,
    });

  const loadRedemptions = useCallback(
    async (refreshing = false) => {
      const requestId = ++requestIdRef.current;

      if (!enabled || !familyId) {
        setState({
          key,
          redemptions: [],
          isLoading: false,
          isRefreshing: false,
          errorMessage:
            enabled && !familyId
              ? 'Família não identificada.'
              : null,
        });

        return;
      }

      setState((previous) => ({
        key,

        redemptions:
          previous.key === key
            ? previous.redemptions
            : [],

        isLoading:
          !refreshing || previous.key !== key,

        isRefreshing: refreshing,
        errorMessage: null,
      }));

      try {
        const redemptions =
          await getRewardRedemptions(
            familyId,
            {
              ...(status ? { status } : {}),
              ...(childId ? { childId } : {}),
            },
          );

        if (
          requestId !== requestIdRef.current
        ) {
          return;
        }

        setState({
          key,
          redemptions,
          isLoading: false,
          isRefreshing: false,
          errorMessage: null,
        });
      } catch (error) {
        if (
          requestId !== requestIdRef.current
        ) {
          return;
        }

        const apiError = ApiError.from(error);

        let errorMessage =
          apiError.displayMessage;

        if (apiError.statusCode === 403) {
          errorMessage =
            'Você não possui permissão para consultar estes resgates.';
        }

        if (apiError.statusCode === 404) {
          errorMessage =
            'Família não encontrada ou indisponível.';
        }

        setState({
          key,
          redemptions: [],
          isLoading: false,
          isRefreshing: false,
          errorMessage,
        });
      }
    },
    [familyId, status, childId, enabled, key],
  );

  useFocusEffect(
    useCallback(() => {
      void loadRedemptions();

      return () => {
        requestIdRef.current += 1;
      };
    }, [loadRedemptions]),
  );

  useEffect(() => {
    if (!enabled || !familyId) {
      return;
    }

    return subscribeToFamilyUpdates(
      (update) => {
        if (
          update.familyId === familyId &&
          update.type === 'redemptions-changed'
        ) {
          void loadRedemptions(true);
        }
      },
    );
  }, [familyId, enabled, loadRedemptions]);

  const refresh = useCallback(
    () => loadRedemptions(true),
    [loadRedemptions],
  );

  const retry = useCallback(
    () => loadRedemptions(false),
    [loadRedemptions],
  );

  const sameKey = state.key === key;

  return {
    redemptions:
      sameKey && enabled
        ? state.redemptions
        : [],

    isLoading:
      enabled &&
      (!sameKey || state.isLoading),

    isRefreshing:
      sameKey && state.isRefreshing,

    errorMessage:
      sameKey && enabled
        ? state.errorMessage
        : null,

    refresh,
    retry,
  };
}