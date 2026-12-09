import {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  notifyFamilyUpdate,
} from '@/utils/familyUpdates';

import {
  approveTaskCompletion,
  cancelTaskCompletion,
  rejectTaskCompletion,
  submitTaskCompletion,
} from '@/services/taskCompletionService';

import type {
  UploadImage,
} from '@/types/upload';

import type {
  TaskCompletionResponse,
} from '@/schemas/task-completion/task-completion-response.schema';

import type {
  CompletionAction,
} from '@/utils/taskCompletionErrors';

interface ProcessingAction {
  action: CompletionAction;
  targetId: string;
}

export function useTaskCompletionActions() {
  const [processing, setProcessing] =
    useState<ProcessingAction | null>(null);

  const processingRef = useRef(false);

  const execute = useCallback(
    async <T,>(
      action: CompletionAction,
      targetId: string,
      operation: () => Promise<T>,
    ): Promise<T | undefined> => {
      if (processingRef.current) {
        return undefined;
      }

      processingRef.current = true;

      setProcessing({
        action,
        targetId,
      });

      try {
        return await operation();
      } finally {
        processingRef.current = false;
        setProcessing(null);
      }
    },
    [],
  );

  const submit = useCallback(
    (
        familyId: string,
        taskId: string,
        requiredProof: boolean,
        proof?: UploadImage,
    ): Promise<TaskCompletionResponse | undefined> =>
        execute(
        'submit',
        taskId,
        async () => {
            const result = await submitTaskCompletion(
            familyId,
            taskId,
            requiredProof,
            proof,
            );

            notifyFamilyUpdate({
            type: 'tasks-changed',
            familyId,
            });

            return result;
        },
        ),
    [execute],
    );

  const approve = useCallback(
    (
        familyId: string,
        completionId: string,
    ): Promise<TaskCompletionResponse | undefined> =>
        execute(
        'approve',
        completionId,
        async () => {
            const result = await approveTaskCompletion(
            familyId,
            completionId,
            );

            notifyFamilyUpdate({
            type: 'tasks-changed',
            familyId,
            });

            notifyFamilyUpdate({
            type: 'points-changed',
            familyId,
            childId: result.childId,
            });

            return result;
        },
        ),
    [execute],
    );

  const reject = useCallback(
    (
        familyId: string,
        completionId: string,
        rejectionReason?: string,
    ): Promise<TaskCompletionResponse | undefined> =>
        execute(
        'reject',
        completionId,
        async () => {
            const result = await rejectTaskCompletion(
            familyId,
            completionId,
            rejectionReason,
            );

            notifyFamilyUpdate({
            type: 'tasks-changed',
            familyId,
            });

            return result;
        },
        ),
    [execute],
    );

  const cancel = useCallback(
    (
        familyId: string,
        completionId: string,
    ): Promise<boolean | undefined> =>
        execute(
        'cancel',
        completionId,
        async () => {
            await cancelTaskCompletion(
            familyId,
            completionId,
            );

            notifyFamilyUpdate({
            type: 'tasks-changed',
            familyId,
            });

            return true;
        },
        ),
    [execute],
    );

  return {
    processing,
    isProcessing: processing !== null,
    submit,
    approve,
    reject,
    cancel,
  };
}