import { Ionicons } from '@expo/vector-icons';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import ScreenScrollView from '@/components/Screen';
import { Colors } from '@/constants/colors';

import {
  useTaskCompletions,
} from '@/hooks/use-task-completions';

import {
  useTaskCompletionActions,
} from '@/hooks/use-task-completion-actions';

import {
  useTaskPermissions,
} from '@/hooks/use-task-permissions';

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

export function TaskCompletionsScreen(
  props: TaskCompletionsScreenProps,
) {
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
  const permissions = useTaskPermissions();
  const actions = useTaskCompletionActions();

  const isResponsible = role === 'responsible';

  const hasPermission =
    !permissions.isLoading &&
    !permissions.errorMessage &&
    (
      isResponsible
        ? permissions.canReview
        : permissions.canSubmit
    );

  const completions = useTaskCompletions(
    familyId,
    isResponsible
      ? { status: 'EM_ANALISE' }
      : { childId },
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
        second.completedAt.getTime() -
        first.completedAt.getTime(),
    );

  async function refreshChildPhoto(
    completion: TaskCompletionResponse,
  ): Promise<string | null> {
    if (!familyId) {
      return null;
    }

    const updated = await getTaskCompletions(
      familyId,
      {
        childId: completion.childId,
        taskId: completion.taskId,
      },
    );

    const matching = updated.find(
      (item) => item.id === completion.id,
    );

    return matching?.child.photoUrl ?? null;
  }

  async function handleAction(
    action: Exclude<CompletionAction, 'submit'>,
    completion: TaskCompletionResponse,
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
      if (
        isResponsible ||
        completion.childId !== childId
      ) {
        return;
      }
    } else if (!isResponsible) {
      return;
    }

    try {
      if (action === 'approve') {
        const result = await actions.approve(
          familyId,
          completion.id,
        );

        if (!result) {
          return;
        }

        await completions.refresh();

        Alert.alert(
          'Conclusão aprovada',
          `${result.task.points} pontos foram creditados para ${result.child.name}.`,
        );
      }

      if (action === 'reject') {
        const result = await actions.reject(
          familyId,
          completion.id,
        );

        if (!result) {
          return;
        }

        await completions.refresh();

        Alert.alert(
          'Conclusão recusada',
          'Nenhum ponto foi creditado. A tarefa voltou a ficar aberta.',
        );
      }

      if (action === 'cancel') {
        const result = await actions.cancel(
          familyId,
          completion.id,
        );

        if (!result) {
          return;
        }

        await completions.refresh();

        Alert.alert(
          'Envio cancelado',
          'A conclusão foi cancelada e a tarefa voltou a ficar aberta.',
        );
      }
    } catch (error) {
      if (
        shouldRefreshAfterCompletionError(error)
      ) {
        await completions.refresh();
      }

      Alert.alert(
        'Não foi possível realizar a ação',
        getTaskCompletionErrorMessage(
          error,
          action,
        ),
      );
    }
  }

  function confirmAction(
    action: Exclude<CompletionAction, 'submit'>,
    completion: TaskCompletionResponse,
  ) {
    if (
      !hasPermission ||
      actions.isProcessing ||
      completions.isRefreshing
    ) {
      return;
    }

    const confirmation = {
      approve: {
        title: 'Aprovar conclusão?',
        message:
          `Deseja aprovar "${completion.task.title}"? ` +
          `${completion.child.name} receberá ${completion.task.points} pontos.`,
        button: 'Aprovar',
      },

      reject: {
        title: 'Recusar conclusão?',
        message:
          `Deseja recusar "${completion.task.title}"? ` +
          'Nenhum ponto será creditado.',
        button: 'Recusar',
      },

      cancel: {
        title: 'Cancelar envio?',
        message:
          'Sua comprovação, caso exista, será removida e a tarefa ficará aberta novamente.',
        button: 'Cancelar envio',
      },
    }[action];

    Alert.alert(
      confirmation.title,
      confirmation.message,
      [
        {
          text: 'Voltar',
          style: 'cancel',
        },
        {
          text: confirmation.button,
          style:
            action === 'approve'
              ? 'default'
              : 'destructive',

          onPress: () => {
            void handleAction(
              action,
              completion,
            );
          },
        },
      ],
    );
  }

  async function refreshScreen() {
    if (actions.isProcessing) {
        return;
    }

    await Promise.all([
        completions.refresh(),
        onRefreshPoints?.(),
    ]);
  }

  function renderMessage(
    message: string,
    onRetry?: () => void,
  ) {
    return (
      <View style={styles.messageCard}>
        <Ionicons
          name="alert-circle-outline"
          size={32}
          color={Colors.textGray}
        />

        <Text style={styles.messageText}>
          {message}
        </Text>

        {onRetry && (
          <Pressable
            accessibilityRole="button"
            onPress={onRetry}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>
              Tentar novamente
            </Text>
          </Pressable>
        )}
      </View>
    );
  }

  if (!familyId) {
    return renderMessage(
      'Não foi possível identificar a família.',
    );
  }

  if (permissions.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator
          size="large"
          color={Colors.primary}
        />

        <Text style={styles.messageText}>
          Verificando permissões...
        </Text>
      </View>
    );
  }

  if (permissions.errorMessage) {
    return renderMessage(
      permissions.errorMessage,
      () => {
        void permissions.retry();
      },
    );
  }

  if (
    !hasPermission ||
    (!isResponsible && !childId)
  ) {
    return renderMessage(
      'Você não tem permissão para acessar estas conclusões.',
    );
  }

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={
              completions.isRefreshing ||
              isRefreshingPoints
          }
          enabled={!actions.isProcessing}
          onRefresh={() => {
              void refreshScreen();
          }}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      <Text style={styles.title}>
        {isResponsible
          ? 'Aguardando aprovação'
          : 'Minhas conclusões'}
      </Text>

      <Text style={styles.description}>
        {isResponsible
          ? 'Confira as tarefas enviadas pelas crianças e aprove ou recuse suas conclusões.'
          : 'Acompanhe suas tarefas enviadas, aprovadas e recusadas.'}
      </Text>

      {completions.isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator
            size="large"
            color={Colors.primary}
          />

          <Text style={styles.messageText}>
            Carregando conclusões...
          </Text>
        </View>
      ) : completions.errorMessage ? (
        renderMessage(
          completions.errorMessage,
          () => {
            void completions.retry();
          },
        )
      ) : visibleCompletions.length === 0 ? (
        <View style={styles.messageCard}>
          <Ionicons
            name="checkmark-circle-outline"
            size={42}
            color={Colors.primary}
          />

          <Text style={styles.emptyTitle}>
            {isResponsible
              ? 'Nenhuma tarefa aguardando aprovação'
              : 'Nenhuma conclusão enviada'}
          </Text>

          <Text style={styles.messageText}>
            {isResponsible
              ? 'Novos envios aparecerão aqui.'
              : 'Conclua uma tarefa para acompanhar sua aprovação.'}
          </Text>
        </View>
      ) : (
        <>
          {isResponsible && (
            <Text style={styles.count}>
              {visibleCompletions.length}{' '}
              {visibleCompletions.length === 1
                ? 'conclusão pendente'
                : 'conclusões pendentes'}
            </Text>
          )}

          {visibleCompletions.map(
            (completion) => (
              <CompletionCard
                key={completion.id}
                completion={completion}
                showChild={isResponsible}
                disabled={
                  actions.isProcessing ||
                  completions.isRefreshing
                }
                isProcessing={
                  actions.processing?.targetId ===
                  completion.id
                }
                onRefreshProof={() =>
                  refreshCompletionProofUrl(
                    familyId,
                    completion.id,
                    completion.taskId,
                  )
                }
                onRefreshChildPhoto={() =>
                  refreshChildPhoto(completion)
                }
                onApprove={
                  isResponsible
                    ? () =>
                        confirmAction(
                          'approve',
                          completion,
                        )
                    : undefined
                }
                onReject={
                  isResponsible
                    ? () =>
                        confirmAction(
                          'reject',
                          completion,
                        )
                    : undefined
                }
                onCancel={
                  !isResponsible &&
                  completion.childId === childId
                    ? () =>
                        confirmAction(
                          'cancel',
                          completion,
                        )
                    : undefined
                }
              />
            ),
          )}
        </>
      )}
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  content: {
    padding: 20,
    gap: 16,
  },

  title: {
    color: Colors.textDark,
    fontSize: 26,
    fontWeight: '700',
  },

  description: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 21,
  },

  count: {
    color: Colors.textGray,
    fontSize: 14,
    fontWeight: '600',
  },

  centered: {
    flex: 1,
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: Colors.background,
  },

  messageCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },

  messageText: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },

  emptyTitle: {
    color: Colors.textDark,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },

  retryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});