import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import ScreenScrollView from '@/components/Screen';
import {
  AppText,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  SectionTitle,
  SheetModal,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Spacing } from '@/constants/theme';
import { useTaskCompletionActions } from '@/hooks/use-task-completion-actions';
import { useTaskCompletions } from '@/hooks/use-task-completions';
import { useTaskPermissions } from '@/hooks/use-task-permissions';
import type {
  TaskCompletionResponse,
} from '@/schemas/task-completion/task-completion-response.schema';
import {
  getTaskCompletions,
  refreshCompletionProofUrl,
} from '@/services/taskCompletionService';
import {
  getTaskCompletionErrorMessage,
  shouldRefreshAfterCompletionError,
  type CompletionAction,
} from '@/utils/taskCompletionErrors';

import { CompletionCard } from './CompletionCard';

type ScreenRole = 'child' | 'responsible';

interface TaskCompletionsScreenProps {
  familyId: string | undefined;
  role: ScreenRole;
  childId?: string;
  onRefreshPoints?: () => Promise<void>;
  isRefreshingPoints?: boolean;
}

type PendingDialog =
  | { action: 'approve' | 'cancel'; completion: TaskCompletionResponse }
  | null;

export function TaskCompletionsScreen(props: TaskCompletionsScreenProps) {
  return (
    <TaskCompletionsContent
      key={`${props.familyId}:${props.role}:${props.childId}`}
      {...props}
    />
  );
}

function TaskCompletionsContent({
  familyId,
  role,
  childId,
  onRefreshPoints,
  isRefreshingPoints = false,
}: TaskCompletionsScreenProps) {
  const toast = useToast();
  const permissions = useTaskPermissions();
  const actions = useTaskCompletionActions();

  const [pendingDialog, setPendingDialog] = useState<PendingDialog>(null);
  const [rejectTarget, setRejectTarget] =
    useState<TaskCompletionResponse | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const isResponsible = role === 'responsible';

  const hasPermission =
    !permissions.isLoading &&
    !permissions.errorMessage &&
    (isResponsible ? permissions.canReview : permissions.canSubmit);

  const completions = useTaskCompletions(
    familyId,
    isResponsible ? { status: 'EM_ANALISE' } : { childId },
    hasPermission,
  );

  const visibleCompletions = completions.completions
    .filter((completion) =>
      isResponsible
        ? completion.status === 'EM_ANALISE'
        : completion.childId === childId,
    )
    .sort(
      (first, second) =>
        second.completedAt.getTime() - first.completedAt.getTime(),
    );

  async function refreshChildPhoto(
    completion: TaskCompletionResponse,
  ): Promise<string | null> {
    if (!familyId) {
      return null;
    }

    const updated = await getTaskCompletions(familyId, {
      childId: completion.childId,
      ...(completion.taskId ? { taskId: completion.taskId } : {}),
    });

    const matching = updated.find((item) => item.id === completion.id);
    return matching?.child.photoUrl ?? null;
  }

  async function handleAction(
    action: Exclude<CompletionAction, 'submit'>,
    completion: TaskCompletionResponse,
    reason?: string,
  ) {
    if (
      !familyId ||
      !hasPermission ||
      actions.isProcessing ||
      completion.status !== 'EM_ANALISE'
    ) {
      return;
    }

    if (action === 'cancel') {
      if (isResponsible || completion.childId !== childId) {
        return;
      }
    } else if (!isResponsible) {
      return;
    }

    try {
      if (action === 'approve') {
        const result = await actions.approve(familyId, completion.id);
        if (!result) return;

        await completions.refresh();
        setPendingDialog(null);
        toast.success(
          `+${result.taskPoints} pontos creditados para ${result.child.name}!`,
        );
      }

      if (action === 'reject') {
        const trimmedReason = reason?.trim() || undefined;
        const result = await actions.reject(
          familyId,
          completion.id,
          trimmedReason,
        );
        if (!result) return;

        await completions.refresh();
        setRejectTarget(null);
        setRejectionReason('');
        toast.info('Conclusão recusada. A tarefa voltou a ficar aberta.');
      }

      if (action === 'cancel') {
        const result = await actions.cancel(familyId, completion.id);
        if (!result) return;

        await completions.refresh();
        setPendingDialog(null);
        toast.info('Envio cancelado. A tarefa voltou a ficar aberta.');
      }
    } catch (error) {
      if (shouldRefreshAfterCompletionError(error)) {
        await completions.refresh();
      }

      setPendingDialog(null);
      setRejectTarget(null);
      toast.error(getTaskCompletionErrorMessage(error, action));
    }
  }

  function openApproveOrCancel(
    action: 'approve' | 'cancel',
    completion: TaskCompletionResponse,
  ) {
    if (
      !hasPermission ||
      actions.isProcessing ||
      completions.isRefreshing
    ) {
      return;
    }

    setPendingDialog({ action, completion });
  }

  function openRejectModal(completion: TaskCompletionResponse) {
    if (
      !hasPermission ||
      actions.isProcessing ||
      completions.isRefreshing
    ) {
      return;
    }

    setRejectionReason('');
    setRejectTarget(completion);
  }

  async function refreshScreen() {
    if (actions.isProcessing) {
      return;
    }

    await Promise.all([completions.refresh(), onRefreshPoints?.()]);
  }

  if (!familyId) {
    return (
      <View style={styles.standaloneState}>
        <ErrorState
          title="Família não identificada"
          message="Volte para a tela inicial e selecione uma família."
        />
      </View>
    );
  }

  if (permissions.isLoading) {
    return (
      <View style={styles.standaloneState}>
        <LoadingState count={2} />
      </View>
    );
  }

  if (permissions.errorMessage) {
    return (
      <View style={styles.standaloneState}>
        <ErrorState
          message={permissions.errorMessage}
          onRetry={() => void permissions.retry()}
        />
      </View>
    );
  }

  if (!hasPermission || (!isResponsible && !childId)) {
    return (
      <View style={styles.standaloneState}>
        <ErrorState
          title="Sem permissão"
          message="Você não tem permissão para acessar estas conclusões."
        />
      </View>
    );
  }

  return (
    <>
      <ScreenScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={completions.isRefreshing || isRefreshingPoints}
            enabled={!actions.isProcessing}
            onRefresh={() => void refreshScreen()}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        <View style={styles.headerBlock}>
          <AppText variant="title">
            {isResponsible ? 'Aguardando aprovação' : 'Minhas conclusões'}
          </AppText>
          <AppText variant="body" color="textSecondary">
            {isResponsible
              ? 'Confira as tarefas enviadas pelas crianças e aprove ou recuse.'
              : 'Acompanhe suas tarefas enviadas, aprovadas e recusadas.'}
          </AppText>
        </View>

        {completions.isLoading ? (
          <LoadingState count={3} />
        ) : completions.errorMessage ? (
          <ErrorState
            message={completions.errorMessage}
            onRetry={() => void completions.retry()}
          />
        ) : visibleCompletions.length === 0 ? (
          <EmptyState
            icon={APP_ICONS.success}
            title={
              isResponsible
                ? 'Tudo em dia por aqui!'
                : 'Nenhuma conclusão enviada'
            }
            description={
              isResponsible
                ? 'Quando uma criança concluir uma tarefa, ela aparecerá aqui para revisão.'
                : 'Conclua uma tarefa para acompanhar sua aprovação.'
            }
          />
        ) : (
          <View style={styles.list}>
            {isResponsible ? (
              <SectionTitle
                title={
                  visibleCompletions.length === 1
                    ? '1 conclusão pendente'
                    : `${visibleCompletions.length} conclusões pendentes`
                }
              />
            ) : null}

            {visibleCompletions.map((completion) => (
              <CompletionCard
                key={completion.id}
                completion={completion}
                showChild={isResponsible}
                disabled={actions.isProcessing || completions.isRefreshing}
                isProcessing={
                  actions.processing?.targetId === completion.id
                }
                onRefreshProof={() =>
                  refreshCompletionProofUrl(
                    familyId,
                    completion.id,
                    completion.taskId ?? undefined,
                  )
                }
                onRefreshChildPhoto={() => refreshChildPhoto(completion)}
                onApprove={
                  isResponsible
                    ? () => openApproveOrCancel('approve', completion)
                    : undefined
                }
                onReject={
                  isResponsible
                    ? () => openRejectModal(completion)
                    : undefined
                }
                onCancel={
                  !isResponsible && completion.childId === childId
                    ? () => openApproveOrCancel('cancel', completion)
                    : undefined
                }
              />
            ))}
          </View>
        )}
      </ScreenScrollView>

      <ConfirmDialog
        visible={pendingDialog !== null}
        title={
          pendingDialog?.action === 'approve'
            ? 'Aprovar conclusão?'
            : 'Cancelar envio?'
        }
        message={
          pendingDialog?.action === 'approve'
            ? `Deseja aprovar "${pendingDialog.completion.taskTitle}"? ${pendingDialog.completion.child.name} receberá ${pendingDialog.completion.taskPoints} pontos.`
            : 'Sua comprovação será removida e a tarefa voltará a ficar aberta.'
        }
        confirmLabel={
          pendingDialog?.action === 'approve' ? 'Aprovar' : 'Cancelar envio'
        }
        cancelLabel="Voltar"
        tone={pendingDialog?.action === 'approve' ? 'primary' : 'danger'}
        loading={actions.isProcessing}
        onCancel={() => setPendingDialog(null)}
        onConfirm={() => {
          if (pendingDialog) {
            void handleAction(pendingDialog.action, pendingDialog.completion);
          }
        }}
      />

      <SheetModal
        visible={rejectTarget !== null}
        title="Recusar conclusão?"
        subtitle={
          rejectTarget
            ? `"${rejectTarget.taskTitle}" voltará a ficar aberta e nenhum ponto será creditado.`
            : undefined
        }
        onClose={() => {
          if (!actions.isProcessing) {
            setRejectTarget(null);
          }
        }}
      >
        <Input
          label="Motivo (opcional)"
          placeholder="Ex: Faltou guardar os brinquedos da sala"
          value={rejectionReason}
          onChangeText={setRejectionReason}
          multiline
          maxLength={250}
          helperText="A criança verá esse recado para tentar de novo."
        />

        <View style={styles.sheetActions}>
          <Button
            title="Voltar"
            variant="secondary"
            disabled={actions.isProcessing}
            onPress={() => setRejectTarget(null)}
            style={styles.sheetButton}
          />
          <Button
            title="Recusar"
            variant="danger"
            loading={actions.isProcessing}
            haptic
            onPress={() => {
              if (rejectTarget) {
                void handleAction('reject', rejectTarget, rejectionReason);
              }
            }}
            style={styles.sheetButton}
          />
        </View>
      </SheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  standaloneState: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  headerBlock: {
    gap: Spacing.xxs,
  },
  list: {
    gap: Spacing.md,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  sheetButton: {
    flex: 1,
  },
});
