import { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import { ERROR_CODES } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';

import { useChildSession } from '@/hooks/use-child-session';

import {
  useTaskCompletions,
} from '@/hooks/use-task-completions';

import {
  useTaskCompletionActions,
} from '@/hooks/use-task-completion-actions';

import type {
  TaskResponse,
} from '@/schemas/task/task-response.schema';

import type {
  UploadImage,
} from '@/types/upload';

import {
  getTaskById,
} from '@/services/taskService';

import {
  refreshCompletionProofUrl,
} from '@/services/taskCompletionService';

import {
  getLatestTaskCompletion,
  getSubmissionBlockedReason,
  canCancelTaskCompletion,
} from '@/utils/taskCompletion';

import {
  getTaskCompletionErrorMessage,
  shouldRefreshAfterCompletionError,
} from '@/utils/taskCompletionErrors';

import { CompletionCard } from './CompletionCard';
import { TaskCompletionForm } from './TaskCompletionForm';

interface ChildTaskCompletionProps {
  familyId: string;
  task: TaskResponse;
  canSubmit: boolean;
  onChanged: () => Promise<void>;
  onProcessingChange: (processing: boolean) => void;
}

export function ChildTaskCompletion({
  familyId,
  task,
  canSubmit,
  onChanged,
  onProcessingChange,
}: ChildTaskCompletionProps) {
  const { session } = useChildSession();
  const childId = session.user.id;

  const actions = useTaskCompletionActions();

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const completions = useTaskCompletions(
    familyId,
    {
      childId,
      taskId: task.id,
    },
    canSubmit,
  );

  const latestCompletion = getLatestTaskCompletion(
    completions.completions.filter(
      (completion) =>
        completion.childId === childId,
    ),
    task.id,
  );

  const blockedReason = getSubmissionBlockedReason(
    task,
    latestCompletion,
  );

  const isBusy =
    actions.isProcessing ||
    completions.isRefreshing;

  useEffect(() => {
    onProcessingChange(actions.isProcessing);

    return () => {
      onProcessingChange(false);
    };
  }, [
    actions.isProcessing,
    onProcessingChange,
  ]);

  async function refreshData() {
    await completions.refresh();
    await onChanged();
  }

  async function handleSubmit(proof?: UploadImage) {
    if (
      !canSubmit ||
      isBusy ||
      completions.isLoading ||
      completions.errorMessage
    ) {
      return;
    }

    const currentBlockedReason =
      getSubmissionBlockedReason(
        task,
        latestCompletion,
      );

    if (currentBlockedReason) {
      setErrorMessage(currentBlockedReason);
      return;
    }

    if (task.requiredProof && !proof) {
      setErrorMessage(
        'Selecione uma foto de comprovação.',
      );
      return;
    }

    setErrorMessage(null);

    try {
      const result = await actions.submit(
        familyId,
        task.id,
        task.requiredProof,
        task.requiredProof
          ? proof
          : undefined,
      );

      if (!result) {
        return;
      }

      await refreshData();

      Alert.alert(
        'Conclusão enviada',
        'Sua tarefa foi enviada e está aguardando aprovação de um responsável.',
      );
    } catch (error) {
      const apiError = ApiError.from(error);

      let currentStatus = task.status;

      if (
        apiError.code === ERROR_CODES.TASK_NOT_OPEN
      ) {
        try {
          const updated = await getTaskById(
            familyId,
            task.id,
          );

          currentStatus = updated.status;
        } catch {
          // Mantém o último status conhecido.
        }
      }

      const message =
        getTaskCompletionErrorMessage(
          error,
          'submit',
          currentStatus,
        );

      setErrorMessage(message);

      Alert.alert(
        'Não foi possível concluir',
        message,
      );

      if (
        shouldRefreshAfterCompletionError(error)
      ) {
        await refreshData();
      }
    }
  }

  function confirmSubmit(proof?: UploadImage) {
    if (!canSubmit || isBusy || blockedReason) {
      return;
    }

    Alert.alert(
      'Concluir tarefa?',
      `Deseja enviar "${task.title}" para aprovação?`,
      [
        {
          text: 'Voltar',
          style: 'cancel',
        },
        {
          text: 'Concluir',
          onPress: () => {
            void handleSubmit(proof);
          },
        },
      ],
    );
  }

  async function handleCancel() {
    if (
      !canSubmit ||
      isBusy ||
      !latestCompletion ||
      !canCancelTaskCompletion(
        latestCompletion,
        childId,
      )
    ) {
      return;
    }

    setErrorMessage(null);

    try {
      const result = await actions.cancel(
        familyId,
        latestCompletion.id,
      );

      if (!result) {
        return;
      }

      await refreshData();

      Alert.alert(
        'Envio cancelado',
        'A tarefa voltou a ficar aberta.',
      );
    } catch (error) {
      const message =
        getTaskCompletionErrorMessage(
          error,
          'cancel',
        );

      setErrorMessage(message);

      Alert.alert(
        'Não foi possível cancelar',
        message,
      );

      if (
        shouldRefreshAfterCompletionError(error)
      ) {
        await refreshData();
      }
    }
  }

  function confirmCancel() {
    if (!canSubmit || isBusy) {
      return;
    }

    Alert.alert(
      'Cancelar envio?',
      'Sua conclusão e a comprovação enviada serão removidas. A tarefa ficará aberta novamente.',
      [
        {
          text: 'Voltar',
          style: 'cancel',
        },
        {
          text: 'Cancelar envio',
          style: 'destructive',
          onPress: () => {
            void handleCancel();
          },
        },
      ],
    );
  }

  if (!canSubmit) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>
          Não foi possível confirmar sua permissão
          para concluir tarefas.
        </Text>
      </View>
    );
  }

  if (completions.isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={Colors.primary} />

        <Text style={styles.message}>
          Consultando situação da tarefa...
        </Text>
      </View>
    );
  }

  if (completions.errorMessage) {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>
          {completions.errorMessage}
        </Text>

        <Pressable
          onPress={() => void completions.retry()}
        >
          <Text style={styles.link}>
            Tentar novamente
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {latestCompletion && (
        <>
          <Text style={styles.heading}>
            Minha última conclusão
          </Text>

          <CompletionCard
            completion={latestCompletion}
            disabled={isBusy}
            isProcessing={
              actions.processing?.action === 'cancel'
            }
            onRefreshProof={() =>
              refreshCompletionProofUrl(
                familyId,
                latestCompletion.id,
                task.id,
              )
            }
            onCancel={
              canCancelTaskCompletion(
                latestCompletion,
                childId,
              )
                ? confirmCancel
                : undefined
            }
          />

          {latestCompletion.status === 'RECUSADA' &&
            !blockedReason && (
              <Text style={styles.message}>
                Você pode realizar a tarefa novamente
                e enviar uma nova conclusão.
              </Text>
            )}
        </>
      )}

      <TaskCompletionForm
        key={`${task.id}:${latestCompletion?.id ?? 'new'}`}
        requiredProof={task.requiredProof}
        blockedReason={blockedReason}
        disabled={isBusy}
        isSubmitting={
          actions.processing?.action === 'submit'
        }
        errorMessage={errorMessage}
        onSubmit={confirmSubmit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },

  heading: {
    color: Colors.textDark,
    fontSize: 19,
    fontWeight: '700',
  },

  message: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 21,
  },

  error: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 21,
  },

  link: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});