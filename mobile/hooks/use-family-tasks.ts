
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { ApiError } from '@/errors/ApiError';

import type {
  TaskSummary,
} from '@/schemas/task/task-response.schema';

import {
  getTasks,
  getTaskById,
} from '@/services/taskService';

export interface TaskListItem extends TaskSummary {
  imageUrl: string | null;
}

interface TasksState {
  familyId: string;
  tasks: TaskListItem[];
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
}

const DETAILS_BATCH_SIZE = 4;

export function useFamilyTasks(
  familyId: string | undefined,
) {
  const [state, setState] =
    useState<TasksState | null>(null);

  const requestIdRef = useRef(0);

  const currentState =
    state !== null && state.familyId === familyId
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
        tasks:
          refreshing &&
          previous !== null &&
          previous.familyId === familyId
            ? previous.tasks
            : [],
        isLoading: !refreshing,
        isRefreshing: refreshing,
        errorMessage: null,
      }));

      try {
        const summaries = await getTasks(familyId);

        if (requestId !== requestIdRef.current) {
          return;
        }

        const tasks: TaskListItem[] =
          summaries.map((task) => ({
            ...task,
            imageUrl: null,
          }));

        setState({
          familyId,
          tasks,
          isLoading: false,
          isRefreshing: refreshing,
          errorMessage: null,
        });

        for (
          let index = 0;
          index < summaries.length;
          index += DETAILS_BATCH_SIZE
        ) {
          if (requestId !== requestIdRef.current) {
            return;
          }

          const batch = summaries.slice(
            index,
            index + DETAILS_BATCH_SIZE,
          );

          const results = await Promise.all(
            batch.map(async (task) => {
              try {
                const details = await getTaskById(
                  familyId,
                  task.id,
                );

                return {
                  ...task,
                  imageUrl: details.imageUrl,
                };
              } catch {
                return {
                  ...task,
                  imageUrl: null,
                };
              }
            }),
          );

          if (requestId !== requestIdRef.current) {
            return;
          }

          const resultsById = new Map(
            results.map((task) => [task.id, task]),
          );

          setState((previous) => {
            if (
              previous === null ||
              previous.familyId !== familyId
            ) {
              return previous;
            }

            return {
              ...previous,
              tasks: previous.tasks.map(
                (task) =>
                  resultsById.get(task.id) ?? task,
              ),
            };
          });
        }
      } catch (error) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        const apiError = ApiError.from(error);

        let message = apiError.displayMessage;

        if (apiError.statusCode === 403) {
          message =
            'Você não tem permissão para acessar esta família.';
        }

        if (apiError.statusCode === 404) {
          message =
            'Família não encontrada ou indisponível.';
        }

        setState({
          familyId,
          tasks: [],
          isLoading: false,
          isRefreshing: false,
          errorMessage: message,
        });
      } finally {
        if (requestId === requestIdRef.current) {
          setState((previous) => {
            if (
              previous === null ||
              previous.familyId !== familyId
            ) {
              return previous;
            }

            return {
              ...previous,
              isLoading: false,
              isRefreshing: false,
            };
          });
        }
      }
    },
    [familyId],
  );

  useFocusEffect(
    useCallback(() => {
      void loadTasks();

      return () => {
        requestIdRef.current += 1;
      };
    }, [loadTasks]),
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
