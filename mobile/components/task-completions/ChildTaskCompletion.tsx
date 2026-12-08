import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  ConfirmDialog,
  ErrorState,
  LoadingState,
  SectionTitle,
  useCelebration,
  useToast,
} from '@/components/ui';
import { ERROR_CODES } from '@/constants/error-codes';
import { Spacing } from '@/constants/theme';
import { ApiError } from '@/errors/ApiError';
import { useChildSession } from '@/hooks/use-child-session';
import { useTaskCompletionActions } from '@/hooks/use-task-completion-actions';
import { useTaskCompletions } from '@/hooks/use-task-completions';
import type { TaskResponse } from '@/schemas/task/task-response.schema';
import { refreshCompletionProofUrl } from '@/services/taskCompletionService';
import { getTaskById } from '@/services/taskService';
import type { UploadImage } from '@/types/upload';
import {
  canCancelTaskCompletion,
  getLatestTaskCompletion,
  getSubmissionBlockedReason,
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
  const toast = useToast();
  const celebration = useCelebration();
  const childId = session.user.id;

  const actions = useTaskCompletionActions();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingSubmitProof, setPendingSubmitProof] = useState<
    { proof?: UploadImage } | null
  >(null);
  const [cancelDialogVisible, setCancelDialogVisible] = useState(false);

  const completions = useTaskCompletions(
    familyId,
    { childId, taskId: task.id },
    canSubmit,
  );

  const latestCompletion = getLatestTaskCompletion(
    completions.completions.filter(
      (completion) => completion.childId === childId,
    ),
    task.id,
  );

  const blockedReason = getSubmissionBlockedReason(task, latestCompletion);
  const isBusy = actions.isProcessing || completions.isRefreshing;

  useEffect(() => {
    onProcessingChange(actions.isProcessing);

    return () => {
      onProcessingChange(false);
    };
  }, [actions.isProcessing, onProcessingChange]);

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

    const currentBlockedReason = getSubmissionBlockedReason(
      task,
      latestCompletion,
    );

    if (currentBlockedReason) {
      setErrorMessage(currentBlockedReason);
      setPendingSubmitProof(null);
      return;
    }

    if (task.requiredProof && !proof) {
      setErrorMessage('Selecione uma foto de comprovação.');
      setPendingSubmitProof(null);
      return;
    }

    setErrorMessage(null);

    try {
      const result = await actions.submit(
        familyId,
        task.id,
        task.requiredProof,
        task.requiredProof ? proof : undefined,
      );

      if (!result) {
        return;
      }

      setPendingSubmitProof(null);
      await refreshData();

      celebration.celebrate({
        title: 'Tarefa enviada!',
        subtitle:
          'Agora é só esperar o responsável aprovar para ganhar seus pontos.',
        points: task.points,
      });
    } catch (error) {
      const apiError = ApiError.from(error);
      let currentStatus = task.status;

      if (apiError.code === ERROR_CODES.TASK_NOT_OPEN) {
        try {
          const updated = await getTaskById(familyId, task.id);
          currentStatus = updated.status;
        } catch {
          // Mantém o último status conhecido.
        }
      }

      const message = getTaskCompletionErrorMessage(
        error,
        'submit',
        currentStatus,
      );

      setPendingSubmitProof(null);
      setErrorMessage(message);
      toast.error(message);

      if (shouldRefreshAfterCompletionError(error)) {
        await refreshData();
      }
    }
  }

  function confirmSubmit(proof?: UploadImage) {
    if (!canSubmit || isBusy || blockedReason) {
      return;
    }

    setPendingSubmitProof({ proof });
  }

  async function handleCancel() {
    if (
      !canSubmit ||
      isBusy ||
      !latestCompletion ||
      !canCancelTaskCompletion(latestCompletion, childId)
    ) {
      return;
    }

    setErrorMessage(null);

    try {
      const result = await actions.cancel(familyId, latestCompletion.id);
      if (!result) {
        return;
      }

      setCancelDialogVisible(false);
      await refreshData();
      toast.info('Envio cancelado. A tarefa voltou a ficar aberta.');
    } catch (error) {
      const message = getTaskCompletionErrorMessage(error, 'cancel');
      setCancelDialogVisible(false);
      setErrorMessage(message);
      toast.error(message);

      if (shouldRefreshAfterCompletionError(error)) {
        await refreshData();
      }
    }
  }

  if (!canSubmit) {
    return (
      <ErrorState
        title="Sem permissão"
        message="Não foi possível confirmar sua permissão para concluir tarefas."
      />
    );
  }

  if (completions.isLoading) {
    return <LoadingState count={1} />;
  }

  if (completions.errorMessage) {
    return (
      <ErrorState
        message={completions.errorMessage}
        onRetry={() => void completions.retry()}
      />
    );
  }

  return (
    <>
      <View style={styles.container}>
        {latestCompletion ? (
          <>
            <SectionTitle title="Minha última conclusão" />

            <CompletionCard
              completion={latestCompletion}
              disabled={isBusy}
              isProcessing={actions.processing?.action === 'cancel'}
              onRefreshProof={() =>
                refreshCompletionProofUrl(
                  familyId,
                  latestCompletion.id,
                  task.id,
                )
              }
              onCancel={
                canCancelTaskCompletion(latestCompletion, childId)
                  ? () => setCancelDialogVisible(true)
                  : undefined
              }
            />

            {latestCompletion.status === 'RECUSADA' && !blockedReason ? (
              <AppText variant="body" color="textSecondary">
                Você pode realizar a tarefa novamente e enviar uma nova conclusão.
              </AppText>
            ) : null}
          </>
        ) : null}

        <TaskCompletionForm
          key={`${task.id}:${latestCompletion?.id ?? 'new'}`}
          requiredProof={task.requiredProof}
          blockedReason={blockedReason}
          disabled={isBusy}
          isSubmitting={actions.processing?.action === 'submit'}
          errorMessage={errorMessage}
          onSubmit={confirmSubmit}
        />
      </View>

      <ConfirmDialog
        visible={pendingSubmitProof !== null}
        title="Enviar tarefa?"
        message={`Deseja enviar "${task.title}" para aprovação do responsável?`}
        confirmLabel="Enviar"
        cancelLabel="Voltar"
        tone="primary"
        loading={actions.isProcessing}
        onCancel={() => setPendingSubmitProof(null)}
        onConfirm={() => {
          if (pendingSubmitProof) {
            void handleSubmit(pendingSubmitProof.proof);
          }
        }}
      />

      <ConfirmDialog
        visible={cancelDialogVisible}
        title="Cancelar envio?"
        message="Sua conclusão e a foto enviada serão removidas, e a tarefa ficará aberta novamente."
        confirmLabel="Cancelar envio"
        cancelLabel="Voltar"
        tone="danger"
        loading={actions.isProcessing}
        onCancel={() => setCancelDialogVisible(false)}
        onConfirm={() => void handleCancel()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
});
