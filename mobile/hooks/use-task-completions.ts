import { useFocusEffect } from 'expo-router';
import {
  useCallback,
  useRef,
  useState,
} from 'react';

import { ApiError } from '@/errors/ApiError';

import type {
  TaskCompletionQuery,
} from '@/schemas/task-completion/task-completion-query.schema';

import type {
  TaskCompletionResponse,
} from '@/schemas/task-completion/task-completion-response.schema';

import {
  getTaskCompletions,
} from '@/services/taskCompletionService';

interface CompletionsState {
  key: string;
  completions: TaskCompletionResponse[];
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
}

export function useTaskCompletions(
  familyId: string | undefined,
  filters: TaskCompletionQuery = {},
  enabled = true,
) {
  const {
    status,
    childId,
    taskId,
  } = filters;

  const stateKey = JSON.stringify([
    familyId,
    status,
    childId,
    taskId,
    enabled,
  ]);

  const [state, setState] =
    useState<CompletionsState | null>(null);

  const requestIdRef = useRef(0);

  const currentState =
    state !== null &&
    state.key === stateKey
      ? state
      : null;

  const loadCompletions = useCallback(
    async (refreshing = false) => {
      const requestId = ++requestIdRef.current;

      if (!familyId || !enabled) {
        setState(null);
        return;
      }

      setState((previous) => ({
        key: stateKey,

        completions:
          refreshing &&
          previous !== null &&
          previous.key === stateKey
            ? previous.completions
            : [],

        isLoading: !refreshing,
        isRefreshing: refreshing,
        errorMessage: null,
      }));

      try {
        const completions =
          await getTaskCompletions(
            familyId,
            {
              status,
              childId,
              taskId,
            },
          );

        if (requestId !== requestIdRef.current) {
          return;
        }

        setState({
          key: stateKey,
          completions,
          isLoading: false,
          isRefreshing: false,
          errorMessage: null,
        });
      } catch (error) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        const apiError = ApiError.from(error);

        let message = apiError.displayMessage;

        if (apiError.statusCode === 403) {
          message =
            'Você não tem permissão para consultar estas conclusões.';
        } else if (apiError.statusCode === 404) {
          message =
            'Família não encontrada ou indisponível.';
        }

        setState({
          key: stateKey,
          completions: [],
          isLoading: false,
          isRefreshing: false,
          errorMessage: message,
        });
      }
    },
    [
      familyId,
      status,
      childId,
      taskId,
      stateKey,
      enabled,
    ],
  );

  useFocusEffect(
    useCallback(() => {
      void loadCompletions();

      return () => {
        requestIdRef.current += 1;
      };
    }, [loadCompletions]),
  );

  const refresh = useCallback(
    () => loadCompletions(true),
    [loadCompletions],
  );

  const retry = useCallback(
    () => loadCompletions(),
    [loadCompletions],
  );

  return {
    completions:
      currentState?.completions ?? [],

    isLoading:
      enabled && Boolean(familyId)
        ? currentState?.isLoading ?? true
        : false,

    isRefreshing:
      currentState?.isRefreshing ?? false,

    errorMessage:
      enabled && !familyId
        ? 'Não foi possível identificar a família.'
        : currentState?.errorMessage ?? null,

    refresh,
    retry,
  };
}