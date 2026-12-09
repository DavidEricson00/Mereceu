import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { ApiError } from '@/errors/ApiError';
import type { TaskCategory, TaskStatus } from '@/schemas/task/task-enums.schema';
import type { TaskResponse } from '@/schemas/task/task-response.schema';
import { getTasks, type GetTasksFilters } from '@/services/taskService';
import { subscribeToFamilyUpdates } from '@/utils/familyUpdates';

export type TaskListItem = TaskResponse;

interface TasksState {
  familyId: string;
  filterKey: string;
  tasks: TaskListItem[];
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
}

export function useFamilyTasks(
  familyId: string | undefined,
  filtersOrStatus?: TaskStatus | GetTasksFilters,
) {
  const status: TaskStatus | undefined =
    typeof filtersOrStatus === 'string'
      ? filtersOrStatus
      : filtersOrStatus?.status;
  const category: TaskCategory | undefined =
    typeof filtersOrStatus === 'string'
      ? undefined
      : filtersOrStatus?.category;
  const filterKey = `${status ?? ''}:${category ?? ''}`;

  const [state, setState] = useState<TasksState | null>(null);
  const requestIdRef = useRef(0);

  const currentState =
    state !== null &&
    state.familyId === familyId &&
    state.filterKey === filterKey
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
        filterKey,
        tasks:
          refreshing &&
          previous !== null &&
          previous.familyId === familyId &&
          previous.filterKey === filterKey
            ? previous.tasks
            : [],
        isLoading: !refreshing,
        isRefreshing: refreshing,
        errorMessage: null,
      }));

      try {
        const tasks = await getTasks(familyId, { status, category });

        if (requestId !== requestIdRef.current) {
          return;
        }

        setState({
          familyId,
          filterKey,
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
          message = 'Você não tem permissão para acessar esta família.';
        } else if (apiError.statusCode === 404) {
          message = 'Família não encontrada ou indisponível.';
        }

        setState({
          familyId,
          filterKey,
          tasks: [],
          isLoading: false,
          isRefreshing: false,
          errorMessage: message,
        });
      }
    },
    [familyId, filterKey, status, category],
  );

  useFocusEffect(
    useCallback(() => {
      void loadTasks();

      const unsubscribe = subscribeToFamilyUpdates((update) => {
        if (update.type === 'tasks-changed' && update.familyId === familyId) {
          void loadTasks(true);
        }
      });

      return () => {
        unsubscribe();
        requestIdRef.current += 1;
      };
    }, [loadTasks, familyId]),
  );

  const refresh = useCallback(() => loadTasks(true), [loadTasks]);
  const retry = useCallback(() => loadTasks(), [loadTasks]);

  return {
    tasks: currentState?.tasks ?? [],
    isLoading: familyId ? (currentState?.isLoading ?? true) : false,
    isRefreshing: currentState?.isRefreshing ?? false,
    errorMessage: !familyId
      ? 'Não foi possível identificar a família selecionada.'
      : (currentState?.errorMessage ?? null),
    refresh,
    retry,
  };
}
