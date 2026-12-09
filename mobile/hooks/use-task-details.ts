
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { ApiError } from '@/errors/ApiError';

import type {
  TaskResponse,
} from '@/schemas/task/task-response.schema';

import { getTaskById } from '@/services/taskService';

interface TaskDetailsState {
  familyId: string;
  taskId: string;
  task: TaskResponse | null;
  isLoading: boolean;
  errorMessage: string | null;
}

export function useTaskDetails(
  familyId: string | undefined,
  taskId: string | undefined,
) {
  const [state, setState] =
    useState<TaskDetailsState | null>(null);

  const requestIdRef = useRef(0);

  const currentState =
    state !== null &&
    state.familyId === familyId &&
    state.taskId === taskId
      ? state
      : null;

  const loadTask = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!familyId || !taskId) {
      setState(null);
      return;
    }

    setState({
      familyId,
      taskId,
      task: null,
      isLoading: true,
      errorMessage: null,
    });

    try {
      const task = await getTaskById(
        familyId,
        taskId,
      );

      if (requestId !== requestIdRef.current) {
        return;
      }

      setState({
        familyId,
        taskId,
        task,
        isLoading: false,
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
          'Você não tem permissão para acessar esta tarefa.';
      }

      if (apiError.statusCode === 404) {
        message =
          'Tarefa não encontrada ou excluída.';
      }

      setState({
        familyId,
        taskId,
        task: null,
        isLoading: false,
        errorMessage: message,
      });
    }
  }, [familyId, taskId]);

  useEffect(() => {
    void loadTask();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadTask]);

  const refreshImageUrl = useCallback(async () => {
    if (!familyId || !taskId) {
      return null;
    }

    const task = await getTaskById(
      familyId,
      taskId,
    );

    return task.imageUrl;
  }, [familyId, taskId]);

  return {
    task: currentState?.task ?? null,
    isLoading:
      familyId && taskId
        ? currentState?.isLoading ?? true
        : false,
    errorMessage:
      !familyId || !taskId
        ? 'Não foi possível identificar a tarefa.'
        : currentState?.errorMessage ?? null,
    retry: loadTask,
    refreshImageUrl,
  };
}
