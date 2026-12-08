import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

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
  LoadingState,
  SectionTitle,
  useToast,
} from '@/components/ui';
import { TASK_CATEGORIES } from '@/constants/tasks';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
  TouchTarget,
} from '@/constants/theme';
import { useFamilyTasks } from '@/hooks/use-family-tasks';
import { useScreenBack } from '@/hooks/use-screen-back';
import { useTaskDetails } from '@/hooks/use-task-details';
import { useTaskPermissions } from '@/hooks/use-task-permissions';
import {
  taskCategorySchema,
  type TaskCategory,
} from '@/schemas/task/task-enums.schema';
import { deleteTask, getTaskById } from '@/services/taskService';

interface TasksScreenProps {
  familyId: string | undefined;
  allowManagement: boolean;
}

type ScreenMode =
  | { type: 'list' }
  | { type: 'create' }
  | { type: 'details'; taskId: string }
  | { type: 'edit'; taskId: string };

export function TasksScreen({ familyId, allowManagement }: TasksScreenProps) {
  return (
    <TasksScreenContent
      key={familyId ?? 'no-family'}
      familyId={familyId}
      allowManagement={allowManagement}
    />
  );
}

function TasksScreenContent({ familyId, allowManagement }: TasksScreenProps) {
  const toast = useToast();
  const [mode, setMode] = useState<ScreenMode>({ type: 'list' });
  const [selectedCategory, setSelectedCategory] = useState<
    TaskCategory | 'ALL'
  >('ALL');
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [completionProcessing, setCompletionProcessing] = useState(false);

  const completionProcessingRef = useRef(false);
  const deletingRef = useRef(false);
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
  } = useFamilyTasks(familyId);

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
  const canDeleteTask =
    canManage &&
    details.task !== null &&
    (details.task.status === 'ABERTA' || details.task.status === 'FECHADA');

  const filteredTasks = useMemo(() => {
    if (selectedCategory === 'ALL') {
      return tasks;
    }
    return tasks.filter((task) => task.category === selectedCategory);
  }, [tasks, selectedCategory]);

  useScreenBack({
    enabled: isFocused && (mode.type === 'list' || mode.type === 'details'),
    onBack: () => {
      if (deletingRef.current || completionProcessingRef.current) {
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
          onCancel={() =>
            setMode({ type: 'details', taskId: mode.taskId })
          }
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
                disabled={deleting || completionProcessing}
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
          visible={deleteDialogVisible}
          title="Excluir tarefa?"
          message={
            details.task
              ? `A tarefa "${details.task.title}" e suas conclusões serão excluídas definitivamente.`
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

      {tasks.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: selectedCategory === 'ALL' }}
            onPress={() => setSelectedCategory('ALL')}
            style={[
              styles.filterChip,
              selectedCategory === 'ALL' && styles.filterChipActive,
            ]}
          >
            <AppText
              variant="caption"
              color={selectedCategory === 'ALL' ? 'onPrimary' : 'textDark'}
              style={styles.filterText}
            >
              Todas
            </AppText>
          </Pressable>

          {taskCategorySchema.options.map((category) => {
            const info = TASK_CATEGORIES[category];
            const active = selectedCategory === category;

            return (
              <Pressable
                key={category}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedCategory(category)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Ionicons
                  name={info.icon}
                  size={IconSize.xs}
                  color={active ? Colors.onPrimary : Colors.primary}
                />
                <AppText
                  variant="caption"
                  color={active ? 'onPrimary' : 'textDark'}
                  style={styles.filterText}
                >
                  {info.label}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {isLoading ? (
        <LoadingState count={3} />
      ) : errorMessage ? (
        <ErrorState
          message={errorMessage}
          onRetry={() => void retry()}
        />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={APP_ICONS.tasks}
          title={
            tasks.length === 0
              ? 'Nenhuma tarefa cadastrada'
              : 'Nenhuma tarefa nesta categoria'
          }
          description={
            tasks.length === 0
              ? canManage
                ? 'Crie a primeira tarefa para começar a pontuação.'
                : 'As tarefas aparecerão aqui assim que forem criadas.'
              : 'Tente selecionar outra categoria acima.'
          }
          actionLabel={
            tasks.length > 0 ? 'Ver todas' : undefined
          }
          onAction={
            tasks.length > 0 ? () => setSelectedCategory('ALL') : undefined
          }
        />
      ) : (
        <View style={styles.list}>
          <SectionTitle
            title={
              filteredTasks.length === 1
                ? '1 tarefa'
                : `${filteredTasks.length} tarefas`
            }
          />

          {filteredTasks.map((task) => (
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
  filterRow: {
    gap: Spacing.xs,
    paddingVertical: Spacing.xxs,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: TouchTarget.min - 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: {
    fontWeight: '600',
  },
  list: {
    gap: Spacing.md,
  },
});
