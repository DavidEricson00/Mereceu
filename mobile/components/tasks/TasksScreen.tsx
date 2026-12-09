import { useIsFocused } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import ScreenScrollView from '@/components/Screen';
import { ChildTaskCompletion } from '@/components/task-completions/ChildTaskCompletion';
import { TaskCard } from '@/components/tasks/TaskCard';
import { TaskDetails } from '@/components/tasks/TaskDetails';
import { TaskForm } from '@/components/tasks/TaskForm';
import {
  AppText,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FilterChips,
  LoadingState,
  SectionTitle,
  useToast,
  type FilterChipOption,
} from '@/components/ui';
import { TASK_CATEGORIES } from '@/constants/tasks';
import {
  APP_ICONS,
  Colors,
  Spacing,
  TASK_STATUS_ICONS,
} from '@/constants/theme';
import { useFamilyTasks } from '@/hooks/use-family-tasks';
import { useScreenBack } from '@/hooks/use-screen-back';
import { useTaskDetails } from '@/hooks/use-task-details';
import { useTaskPermissions } from '@/hooks/use-task-permissions';
import {
  taskCategorySchema,
  type TaskCategory,
  type TaskStatus,
} from '@/schemas/task/task-enums.schema';
import { deleteTask, getTaskById, reopenTask } from '@/services/taskService';
import { notifyFamilyUpdate } from '@/utils/familyUpdates';
import { isTaskExpired } from '@/utils/taskCompletion';

interface TasksScreenProps {
  familyId: string | undefined;
  allowManagement: boolean;
}

type ScreenMode =
  | { type: 'list' }
  | { type: 'create' }
  | { type: 'details'; taskId: string }
  | { type: 'edit'; taskId: string };

type StatusFilterValue = TaskStatus | 'ALL';

const RESPONSIBLE_STATUS_OPTIONS: readonly FilterChipOption<StatusFilterValue>[] =
  [
    { value: 'ALL', label: 'Todas' },
    { value: 'ABERTA', label: 'Abertas', icon: TASK_STATUS_ICONS.ABERTA },
    {
      value: 'EM_ANALISE',
      label: 'Em análise',
      icon: TASK_STATUS_ICONS.EM_ANALISE,
    },
    { value: 'FECHADA', label: 'Concluídas', icon: TASK_STATUS_ICONS.FECHADA },
  ];

const CHILD_STATUS_OPTIONS: readonly FilterChipOption<StatusFilterValue>[] = [
  { value: 'ABERTA', label: 'Para fazer', icon: TASK_STATUS_ICONS.ABERTA },
  {
    value: 'EM_ANALISE',
    label: 'Em análise',
    icon: TASK_STATUS_ICONS.EM_ANALISE,
  },
  { value: 'FECHADA', label: 'Concluídas', icon: TASK_STATUS_ICONS.FECHADA },
];

export function TasksScreen({ familyId, allowManagement }: TasksScreenProps) {
  return (
    <TasksScreenContent
      key={`${familyId ?? 'no-family'}:${allowManagement}`}
      familyId={familyId}
      allowManagement={allowManagement}
    />
  );
}

function TasksScreenContent({ familyId, allowManagement }: TasksScreenProps) {
  const toast = useToast();
  const [mode, setMode] = useState<ScreenMode>({ type: 'list' });
  const [selectedStatus, setSelectedStatus] = useState<StatusFilterValue>(
    allowManagement ? 'ALL' : 'ABERTA',
  );
  const [selectedCategory, setSelectedCategory] = useState<
    TaskCategory | 'ALL'
  >('ALL');
  const [deleting, setDeleting] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [reopenDialogVisible, setReopenDialogVisible] = useState(false);
  const [completionProcessing, setCompletionProcessing] = useState(false);

  const completionProcessingRef = useRef(false);
  const deletingRef = useRef(false);
  const reopeningRef = useRef(false);
  const isFocused = useIsFocused();

  const handleCompletionProcessingChange = useCallback(
    (processing: boolean) => {
      completionProcessingRef.current = processing;
      setCompletionProcessing(processing);
    },
    [],
  );

  const {
    tasks,
    isLoading,
    isRefreshing,
    errorMessage,
    refresh,
    retry,
  } = useFamilyTasks(familyId, {
    status: selectedStatus === 'ALL' ? undefined : selectedStatus,
    category: selectedCategory === 'ALL' ? undefined : selectedCategory,
  });

  const permissions = useTaskPermissions();

  const canManage =
    allowManagement &&
    permissions.canManage &&
    !permissions.isLoading &&
    !permissions.errorMessage;

  const selectedTaskId =
    mode.type === 'details' || mode.type === 'edit' ? mode.taskId : undefined;

  const details = useTaskDetails(familyId, selectedTaskId);
  const retryDetails = details.retry;

  const wasFocusedRef = useRef(isFocused);

  useEffect(() => {
    const returnedToScreen = isFocused && !wasFocusedRef.current;
    wasFocusedRef.current = isFocused;

    if (returnedToScreen && mode.type === 'details') {
      void retryDetails();
    }
  }, [isFocused, mode.type, retryDetails]);

  const refreshAfterCompletion = useCallback(async () => {
    await Promise.all([refresh(), retryDetails()]);
  }, [refresh, retryDetails]);

  const canEditTask = canManage && details.task?.status === 'ABERTA';
  const canReopenTask = canManage && details.task?.status === 'FECHADA';
  const canDeleteTask =
    canManage &&
    details.task !== null &&
    (details.task.status === 'ABERTA' || details.task.status === 'FECHADA');

  const categoryOptions = useMemo<FilterChipOption<TaskCategory | 'ALL'>[]>(
    () => [
      { value: 'ALL', label: 'Todas as categorias' },
      ...taskCategorySchema.options.map((category) => ({
        value: category,
        label: TASK_CATEGORIES[category].label,
        icon: TASK_CATEGORIES[category].icon,
      })),
    ],
    [],
  );

  useScreenBack({
    enabled: isFocused && (mode.type === 'list' || mode.type === 'details'),
    onBack: () => {
      if (
        deletingRef.current ||
        reopeningRef.current ||
        completionProcessingRef.current
      ) {
        return;
      }

      if (mode.type === 'details') {
        setMode({ type: 'list' });
        return;
      }

      if (allowManagement) {
        router.replace('/(protected)/(responsible)/(main)/home');
      } else {
        router.replace('/(protected)/(child)/(main)/home');
      }
    },
    accessibilityLabel:
      mode.type === 'details'
        ? 'Voltar para tarefas'
        : 'Voltar para a página inicial',
  });

  function returnToList(refreshList = false) {
    setMode({ type: 'list' });
    if (refreshList) {
      void refresh();
    }
  }

  async function handleDelete() {
    if (
      !familyId ||
      !details.task ||
      !canDeleteTask ||
      deletingRef.current
    ) {
      return;
    }

    deletingRef.current = true;
    setDeleting(true);

    try {
      await deleteTask(familyId, details.task.id);
      setDeleteDialogVisible(false);
      returnToList(true);
      toast.success('Tarefa excluída com sucesso.');
    } catch (error) {
      setDeleteDialogVisible(false);
      toast.error(getFriendlyApiErrorMessage(error));
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  async function handleReopen() {
    if (
      !familyId ||
      !details.task ||
      !canReopenTask ||
      reopeningRef.current
    ) {
      return;
    }

    reopeningRef.current = true;
    setReopening(true);

    try {
      await reopenTask(familyId, details.task.id);
      setReopenDialogVisible(false);
      notifyFamilyUpdate({ type: 'tasks-changed', familyId });
      await Promise.all([refresh(), retryDetails()]);
      toast.success('Tarefa reaberta! Já pode ser concluída novamente.');
    } catch (error) {
      setReopenDialogVisible(false);
      toast.error(getFriendlyApiErrorMessage(error));
    } finally {
      reopeningRef.current = false;
      setReopening(false);
    }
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

  if (mode.type === 'create' || mode.type === 'edit') {
    if (permissions.isLoading) {
      return (
        <View style={styles.standaloneState}>
          <LoadingState count={2} />
        </View>
      );
    }

    if (!canManage) {
      return (
        <View style={styles.standaloneState}>
          <ErrorState
            message={
              permissions.errorMessage ??
              'Você não tem permissão para gerenciar tarefas.'
            }
            onRetry={() => void permissions.retry()}
          />
          <Button
            title="Voltar para tarefas"
            variant="ghost"
            onPress={() => returnToList()}
          />
        </View>
      );
    }

    if (mode.type === 'create') {
      return (
        <TaskForm
          key="create-task"
          familyId={familyId}
          onCancel={() => returnToList()}
          onSaved={() => returnToList(true)}
        />
      );
    }

    if (details.task && canEditTask) {
      return (
        <TaskForm
          key={details.task.id}
          familyId={familyId}
          task={details.task}
          onCancel={() => setMode({ type: 'details', taskId: mode.taskId })}
          onSaved={() => returnToList(true)}
        />
      );
    }
  }

  if (mode.type === 'details' || mode.type === 'edit') {
    return (
      <>
        <ScreenScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
        >
          {details.isLoading ? (
            <LoadingState count={2} />
          ) : details.errorMessage ? (
            <View style={styles.stateStack}>
              <ErrorState
                message={details.errorMessage}
                onRetry={() => void details.retry()}
              />
              <Button
                title="Voltar para tarefas"
                variant="ghost"
                onPress={() => returnToList(true)}
              />
            </View>
          ) : details.task ? (
            <>
              {allowManagement && permissions.errorMessage ? (
                <ErrorState
                  message="Não foi possível confirmar as permissões de gerenciamento."
                  onRetry={() => void permissions.retry()}
                />
              ) : null}

              <TaskDetails
                task={details.task}
                onRefreshImage={details.refreshImageUrl}
                onClose={() => returnToList()}
                disabled={deleting || reopening || completionProcessing}
                onReopen={
                  canReopenTask
                    ? () => setReopenDialogVisible(true)
                    : undefined
                }
                onEdit={
                  canEditTask
                    ? () => setMode({ type: 'edit', taskId: mode.taskId })
                    : undefined
                }
                onDelete={
                  canDeleteTask
                    ? () => setDeleteDialogVisible(true)
                    : undefined
                }
              />

              {!allowManagement && mode.type === 'details' ? (
                permissions.isLoading ? (
                  <LoadingState count={1} />
                ) : permissions.errorMessage ? (
                  <ErrorState
                    message={permissions.errorMessage}
                    onRetry={() => void permissions.retry()}
                  />
                ) : (
                  <ChildTaskCompletion
                    key={details.task.id}
                    familyId={familyId}
                    task={details.task}
                    canSubmit={permissions.canSubmit}
                    onChanged={refreshAfterCompletion}
                    onProcessingChange={handleCompletionProcessingChange}
                  />
                )
              ) : null}
            </>
          ) : (
            <Button
              title="Voltar para tarefas"
              variant="ghost"
              onPress={() => returnToList(true)}
            />
          )}
        </ScreenScrollView>

        <ConfirmDialog
          visible={reopenDialogVisible}
          title="Reabrir tarefa?"
          message={
            details.task
              ? `"${details.task.title}" voltará a ficar aberta para ser concluída de novo. O histórico anterior e os pontos já ganhos serão mantidos.${
                  isTaskExpired(details.task.dueDate)
                    ? '\n\nAtenção: o prazo desta tarefa já venceu. Depois de reabrir, atualize ou remova a data limite para que ela possa ser enviada.'
                    : ''
                }`
              : ''
          }
          confirmLabel="Reabrir"
          cancelLabel="Cancelar"
          tone="primary"
          loading={reopening}
          onCancel={() => setReopenDialogVisible(false)}
          onConfirm={() => void handleReopen()}
        />

        <ConfirmDialog
          visible={deleteDialogVisible}
          title="Excluir tarefa?"
          message={
            details.task
              ? `A tarefa "${details.task.title}" será excluída definitivamente. O histórico de conclusões já enviadas será preservado.`
              : ''
          }
          confirmLabel="Excluir"
          cancelLabel="Cancelar"
          tone="danger"
          loading={deleting}
          onCancel={() => setDeleteDialogVisible(false)}
          onConfirm={() => void handleDelete()}
        />
      </>
    );
  }

  const defaultStatus: StatusFilterValue = allowManagement ? 'ALL' : 'ABERTA';
  const hasActiveFilter =
    selectedCategory !== 'ALL' || selectedStatus !== defaultStatus;

  return (
    <ScreenScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => {
            void refresh();
            void permissions.retry();
          }}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      <View style={styles.headerBlock}>
        <AppText variant="title">Tarefas</AppText>
        <AppText variant="body" color="textSecondary">
          {allowManagement
            ? 'Crie e acompanhe as tarefas da sua família.'
            : 'Escolha uma tarefa, cumpra e ganhe pontos!'}
        </AppText>
      </View>

      {allowManagement && permissions.errorMessage ? (
        <ErrorState
          message={permissions.errorMessage}
          onRetry={() => void permissions.retry()}
        />
      ) : null}

      {canManage ? (
        <Button
          title="Nova tarefa"
          variant="primary"
          icon={APP_ICONS.add}
          haptic
          onPress={() => setMode({ type: 'create' })}
        />
      ) : null}

      <View style={styles.filtersBlock}>
        <FilterChips
          options={
            allowManagement
              ? RESPONSIBLE_STATUS_OPTIONS
              : CHILD_STATUS_OPTIONS
          }
          selected={selectedStatus}
          onSelect={setSelectedStatus}
        />
        <FilterChips
          options={categoryOptions}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </View>

      {isLoading ? (
        <LoadingState count={3} />
      ) : errorMessage ? (
        <ErrorState message={errorMessage} onRetry={() => void retry()} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={APP_ICONS.tasks}
          title={
            hasActiveFilter
              ? 'Nenhuma tarefa com estes filtros'
              : 'Nenhuma tarefa encontrada'
          }
          description={
            hasActiveFilter
              ? 'Tente mudar o status ou a categoria acima.'
              : canManage
                ? 'Crie a primeira tarefa para começar a pontuação.'
                : 'As tarefas aparecerão aqui assim que forem criadas.'
          }
          actionLabel={hasActiveFilter ? 'Limpar filtros' : undefined}
          onAction={
            hasActiveFilter
              ? () => {
                  setSelectedStatus(defaultStatus);
                  setSelectedCategory('ALL');
                }
              : undefined
          }
        />
      ) : (
        <View style={styles.list}>
          <SectionTitle
            title={
              tasks.length === 1 ? '1 tarefa' : `${tasks.length} tarefas`
            }
          />

          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onPress={() => setMode({ type: 'details', taskId: task.id })}
              onRefreshImage={async () => {
                const updated = await getTaskById(familyId, task.id);
                return updated.imageUrl;
              }}
            />
          ))}
        </View>
      )}
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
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
    gap: Spacing.md,
  },
  stateStack: {
    gap: Spacing.md,
  },
  headerBlock: {
    gap: Spacing.xxs,
  },
  filtersBlock: {
    gap: Spacing.xs,
  },
  list: {
    gap: Spacing.md,
  },
});
