import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  subscribeToFamilyUpdates,
} from '@/utils/familyUpdates';

import { ApiError } from '@/errors/ApiError';

import type {
  TaskResponse,
} from '@/schemas/task/task-response.schema';

import type {
  TaskStatus,
} from '@/schemas/task/task-enums.schema';

import { getTasks } from '@/services/taskService';

export type TaskListItem = TaskResponse;

interface TasksState {
  familyId: string;
  status: TaskStatus | undefined;
  tasks: TaskListItem[];
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
}

export function useFamilyTasks(
  familyId: string | undefined,
  status?: TaskStatus,
) {
  const [state, setState] =
    useState<TasksState | null>(null);

  const requestIdRef = useRef(0);

  const currentState =
    state !== null &&
    state.familyId === familyId &&
    state.status === status
      ? state
      : null;

  const loadTasks = useCallback(
    async (refreshing = false) => {
      const requestId = ++requestIdRef.current;

      if (!familyId) {
        setState(null);
        return;
      }

      setState((previous) => ({
        familyId,
        status,
        tasks:
          refreshing &&
          previous !== null &&
          previous.familyId === familyId &&
          previous.status === status
            ? previous.tasks
            : [],
        isLoading: !refreshing,
        isRefreshing: refreshing,
        errorMessage: null,
      }));

      try {
        const tasks = await getTasks(
          familyId,
          status,
        );

        if (requestId !== requestIdRef.current) {
          return;
        }

        setState({
          familyId,
          status,
          tasks,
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
            'Você não tem permissão para acessar esta família.';
        } else if (apiError.statusCode === 404) {
          message =
            'Família não encontrada ou indisponível.';
        }

        setState({
          familyId,
          status,
          tasks: [],
          isLoading: false,
          isRefreshing: false,
          errorMessage: message,
        });
      }
    },
    [familyId, status],
  );

  useFocusEffect(
    useCallback(() => {
      void loadTasks();

      const unsubscribe = subscribeToFamilyUpdates(
        (update) => {
          if (
            update.type === 'tasks-changed' &&
            update.familyId === familyId
          ) {
            void loadTasks(true);
          }
        },
      );

      return () => {
        unsubscribe();
        requestIdRef.current += 1;
      };
    }, [
      loadTasks,
      familyId,
    ]),
  );

  const refresh = useCallback(
    () => loadTasks(true),
    [loadTasks],
  );

  const retry = useCallback(
    () => loadTasks(),
    [loadTasks],
  );

  return {
    tasks: currentState?.tasks ?? [],

    isLoading: familyId
      ? currentState?.isLoading ?? true
      : false,

    isRefreshing:
      currentState?.isRefreshing ?? false,

    errorMessage: !familyId
      ? 'Não foi possível identificar a família selecionada.'
      : currentState?.errorMessage ?? null,

    refresh,
    retry,
  };
}