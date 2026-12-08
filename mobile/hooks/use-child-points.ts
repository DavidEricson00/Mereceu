
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  subscribeToFamilyUpdates,
} from '@/utils/familyUpdates';

import { ApiError } from '@/errors/ApiError';
import { useChildSession } from '@/hooks/use-child-session';
import {
  getChildPoints,
  type ChildPoints,
} from '@/services/pointsService';

interface PointsState {
  familyId: string;
  childId: string;
  data: ChildPoints | null;
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
}

export function useChildPoints(
  familyId: string | undefined,
) {
  const { session } = useChildSession();
  const childId = session.user.id;

  const [state, setState] =
    useState<PointsState | null>(null);

  const requestId = useRef(0);

  const currentState =
    state !== null &&
    state.familyId === familyId &&
    state.childId === childId
      ? state
      : null;

  const loadPoints = useCallback(
    async (refreshing = false) => {
      const currentRequest = ++requestId.current;

      if (!familyId) {
        setState(null);
        return;
      }

      setState((previous) => ({
        familyId,
        childId,
        data:
          refreshing &&
          previous !== null &&
          previous.familyId === familyId &&
          previous.childId === childId
            ? previous.data
            : null,
        isLoading: !refreshing,
        isRefreshing: refreshing,
        errorMessage: null,
      }));

      try {
        const result = await getChildPoints(
          familyId,
          childId,
        );

        if (currentRequest !== requestId.current) {
          return;
        }

        setState({
          familyId,
          childId,
          data: result,
          isLoading: false,
          isRefreshing: false,
          errorMessage: result
            ? null
            : 'Você não pertence mais a esta família.',
        });
      } catch (error) {
        if (currentRequest !== requestId.current) {
          return;
        }

        const apiError = ApiError.from(error);

        let message = apiError.displayMessage;

        if (apiError.statusCode === 403) {
          message =
            'Você não tem permissão para acessar esta família.';
        } else if (apiError.statusCode === 404) {
          message =
            'Família não encontrada ou indisponível.';
        }

        setState({
          familyId,
          childId,
          data: null,
          isLoading: false,
          isRefreshing: false,
          errorMessage: message,
        });
      }
    },
    [familyId, childId],
  );

  useFocusEffect(
    useCallback(() => {
      void loadPoints();

      const unsubscribe = subscribeToFamilyUpdates(
        (update) => {
          if (
            update.type === 'points-changed' &&
            update.familyId === familyId &&
            update.childId === childId
          ) {
            void loadPoints(true);
          }
        },
      );

      return () => {
        unsubscribe();
        requestId.current += 1;
      };
    }, [
      loadPoints,
      familyId,
      childId,
    ]),
  );

  const refresh = useCallback(
    () => loadPoints(true),
    [loadPoints],
  );

  const retry = useCallback(
    () => loadPoints(),
    [loadPoints],
  );

  return {
    family: currentState?.data?.family ?? null,
    points: currentState?.data?.points ?? null,
    familyName: currentState?.data?.familyName ?? null,
    isLoading: familyId
      ? currentState?.isLoading ?? true
      : false,
    isRefreshing: currentState?.isRefreshing ?? false,
    errorMessage: !familyId
      ? 'Não foi possível identificar a família selecionada.'
      : currentState?.errorMessage ?? null,
    refresh,
    retry,
  };
}
