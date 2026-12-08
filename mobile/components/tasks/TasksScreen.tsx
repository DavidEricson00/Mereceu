
import { Ionicons } from '@expo/vector-icons';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ChildTaskCompletion,
} from '@/components/task-completions/ChildTaskCompletion';

import { router } from 'expo-router';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useScreenBack } from '@/hooks/use-screen-back';

import { useIsFocused } from '@react-navigation/native';

import { TaskCard } from '@/components/tasks/TaskCard';
import { TaskDetails } from '@/components/tasks/TaskDetails';
import { TaskForm } from '@/components/tasks/TaskForm';

import { Colors } from '@/constants/colors';
import { ApiError } from '@/errors/ApiError';

import { useFamilyTasks } from '@/hooks/use-family-tasks';
import { useTaskDetails } from '@/hooks/use-task-details';
import { useTaskPermissions } from '@/hooks/use-task-permissions';

import {
  deleteTask,
  getTaskById,
} from '@/services/taskService';

interface TasksScreenProps {
  familyId: string | undefined;
  allowManagement: boolean;
}

type ScreenMode =
  | { type: 'list' }
  | { type: 'create' }
  | { type: 'details'; taskId: string }
  | { type: 'edit'; taskId: string };

export function TasksScreen({
  familyId,
  allowManagement,
}: TasksScreenProps) {
  return (
    <TasksScreenContent
      key={familyId ?? 'no-family'}
      familyId={familyId}
      allowManagement={allowManagement}
    />
  );
}

function TasksScreenContent({
  familyId,
  allowManagement,
}: TasksScreenProps) {
  const [mode, setMode] = useState<ScreenMode>({
    type: 'list',
  });

  const [deleting, setDeleting] = useState(false);

  const [
    completionProcessing,
    setCompletionProcessing,
  ] = useState(false);

  const completionProcessingRef = useRef(false);

  const handleCompletionProcessingChange =
    useCallback((processing: boolean) => {
      completionProcessingRef.current = processing;
      setCompletionProcessing(processing);
    }, []);

  const deletingRef = useRef(false);
  const isFocused = useIsFocused();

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
    mode.type === 'details' || mode.type === 'edit'
      ? mode.taskId
      : undefined;

  const details = useTaskDetails(
    familyId,
    selectedTaskId,
  );

  const retryDetails = details.retry;

  const wasFocusedRef = useRef(isFocused);

  useEffect(() => {
    const returnedToScreen =
      isFocused && !wasFocusedRef.current;

    wasFocusedRef.current = isFocused;

    if (
      returnedToScreen &&
      mode.type === 'details'
    ) {
      void retryDetails();
    }
  }, [
    isFocused,
    mode.type,
    retryDetails,
  ]);

  const refreshAfterCompletion =
    useCallback(async () => {
      await Promise.all([
        refresh(),
        retryDetails(),
      ]);
    }, [
      refresh,
      retryDetails,
    ]);

  const canEditTask =
    canManage &&
    details.task?.status === 'ABERTA';

  const canDeleteTask =
    canManage &&
    details.task !== null &&
    (
      details.task.status === 'ABERTA' ||
      details.task.status === 'FECHADA'
    );

  useScreenBack({
    enabled:
      isFocused &&
      (mode.type === 'list' || mode.type === 'details'),

    onBack: () => {
      if (
        deletingRef.current ||
        completionProcessingRef.current
      ) {
        return;
      }

      if (mode.type === 'details') {
        setMode({ type: 'list' });
        return;
      }

      if (allowManagement) {
        router.replace(
          '/(protected)/(responsible)/(main)/home',
        );
      } else {
        router.replace(
          '/(protected)/(child)/(main)/home',
        );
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
      await deleteTask(
        familyId,
        details.task.id,
      );

      returnToList(true);

      Alert.alert(
        'Sucesso',
        'Tarefa excluída com sucesso.',
      );
    } catch (error) {
      Alert.alert(
        'Não foi possível excluir',
        ApiError.from(error).displayMessage,
      );
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  function confirmDelete() {
    if (
      !canDeleteTask ||
      !details.task ||
      deleting
    ) {
      return;
    }

    Alert.alert(
      'Excluir tarefa?',
      `A tarefa "${details.task.title}" será excluída definitivamente. As conclusões enviadas para esta tarefa também serão removidas. Esta ação não pode ser desfeita.`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => void handleDelete(),
        },
      ],
    );
  }

  if (!familyId) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          Não foi possível identificar a família.
        </Text>
      </View>
    );
  }

  if (
    mode.type === 'create' ||
    mode.type === 'edit'
  ) {
    if (permissions.isLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={Colors.primary}
          />

          <Text style={styles.subtitle}>
            Confirmando permissões...
          </Text>
        </View>
      );
    }

    if (!canManage) {
      return (
        <View style={styles.center}>
          <Text style={styles.errorText}>
            {permissions.errorMessage ??
              'Você não tem permissão para gerenciar tarefas.'}
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => void permissions.retry()}
          >
            <Text style={styles.primaryText}>
              Tentar novamente
            </Text>
          </Pressable>

          <Pressable
            onPress={() => returnToList()}
          >
            <Text style={styles.link}>
              Voltar para tarefas
            </Text>
          </Pressable>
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
            setMode({
              type: 'details',
              taskId: mode.taskId,
            })
          }
          onSaved={() => returnToList(true)}
        />
      );
    }
  }

  if (
    mode.type === 'details' ||
    mode.type === 'edit'
  ) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {details.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color={Colors.primary}
            />

            <Text style={styles.subtitle}>
              Carregando tarefa...
            </Text>
          </View>
        ) : details.errorMessage ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {details.errorMessage}
            </Text>

            <Pressable
              onPress={() => void details.retry()}
            >
              <Text style={styles.link}>
                Tentar novamente
              </Text>
            </Pressable>

            <Pressable
              onPress={() => returnToList(true)}
            >
              <Text style={styles.link}>
                Voltar para tarefas
              </Text>
            </Pressable>
          </View>
        ) : details.task ? (
          <>
            {allowManagement &&
              permissions.errorMessage && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>
                    Não foi possível confirmar
                    as permissões de gerenciamento.
                  </Text>

                  <Pressable
                    onPress={() =>
                      void permissions.retry()
                    }
                  >
                    <Text style={styles.link}>
                      Tentar novamente
                    </Text>
                  </Pressable>
                </View>
              )}

            {deleting && (
              <View style={styles.loadingRow}>
                <ActivityIndicator
                  color={Colors.primary}
                />

                <Text style={styles.subtitle}>
                  Excluindo tarefa...
                </Text>
              </View>
            )}

            <TaskDetails
              task={details.task}
              onRefreshImage={
                details.refreshImageUrl
              }
              onClose={() => returnToList()}
              disabled={deleting || completionProcessing}
              onEdit={
                canEditTask
                  ? () =>
                      setMode({
                        type: 'edit',
                        taskId: mode.taskId,
                      })
                  : undefined
              }
              onDelete={
                canDeleteTask
                  ? confirmDelete
                  : undefined
              }
            />
            {!allowManagement &&
              mode.type === 'details' && (
                <>
                  {permissions.isLoading ? (
                    <View style={styles.loadingRow}>
                      <ActivityIndicator
                        color={Colors.primary}
                      />

                      <Text style={styles.subtitle}>
                        Confirmando permissões...
                      </Text>
                    </View>
                  ) : permissions.errorMessage ? (
                    <View style={styles.errorBox}>
                      <Text style={styles.errorText}>
                        {permissions.errorMessage}
                      </Text>

                      <Pressable
                        onPress={() =>
                          void permissions.retry()
                        }
                      >
                        <Text style={styles.link}>
                          Tentar novamente
                        </Text>
                      </Pressable>
                    </View>
                  ) : (
                    <ChildTaskCompletion
                      key={details.task.id}
                      familyId={familyId}
                      task={details.task}
                      canSubmit={permissions.canSubmit}
                      onChanged={refreshAfterCompletion}
                      onProcessingChange={
                        handleCompletionProcessingChange
                      }
                    />
                  )}
                </>
              )}
          </>
        ) : (
          <Pressable
            onPress={() => returnToList(true)}
          >
            <Text style={styles.link}>
              Voltar para tarefas
            </Text>
          </Pressable>
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView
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
      <View style={styles.header}>
        <Text style={styles.heading}>
          Tarefas
        </Text>

        <Text style={styles.subtitle}>
          {allowManagement
            ? 'Gerencie as tarefas da sua família.'
            : 'Confira as tarefas da sua família.'}
        </Text>
      </View>

      {allowManagement &&
        permissions.isLoading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator
              color={Colors.primary}
            />

            <Text style={styles.subtitle}>
              Confirmando permissões...
            </Text>
          </View>
        )}

      {allowManagement &&
        permissions.errorMessage && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {permissions.errorMessage}
            </Text>

            <Pressable
              onPress={() =>
                void permissions.retry()
              }
            >
              <Text style={styles.link}>
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        )}

      {canManage && (
        <Pressable
          style={styles.primaryButton}
          onPress={() =>
            setMode({ type: 'create' })
          }
          accessibilityRole="button"
        >
          <Ionicons
            name="add-circle-outline"
            size={22}
            color="#FFFFFF"
          />

          <Text style={styles.primaryText}>
            Nova tarefa
          </Text>
        </Pressable>
      )}

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={Colors.primary}
          />

          <Text style={styles.subtitle}>
            Carregando tarefas...
          </Text>
        </View>
      ) : errorMessage ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            {errorMessage}
          </Text>

          <Pressable
            onPress={() => void retry()}
          >
            <Text style={styles.link}>
              Tentar novamente
            </Text>
          </Pressable>
        </View>
      ) : tasks.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons
            name="clipboard-outline"
            size={48}
            color={Colors.textGray}
          />

          <Text style={styles.emptyTitle}>
            Nenhuma tarefa cadastrada
          </Text>

          <Text style={styles.emptyText}>
            {canManage
              ? 'Crie uma tarefa para começar.'
              : 'As tarefas aparecerão aqui quando forem cadastradas.'}
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.count}>
            {tasks.length}{' '}
            {tasks.length === 1
              ? 'tarefa cadastrada'
              : 'tarefas cadastradas'}
          </Text>

          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onPress={() =>
                setMode({
                  type: 'details',
                  taskId: task.id,
                })
              }
              onRefreshImage={async () => {
                const updated =
                  await getTaskById(
                    familyId,
                    task.id,
                  );

                return updated.imageUrl;
              }}
            />
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 24,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    gap: 6,
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.textDark,
  },
  subtitle: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 14,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorBox: {
    backgroundColor: '#FFF1F0',
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  errorText: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 21,
  },
  link: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    color: Colors.textDark,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyText: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  count: {
    color: Colors.textGray,
    fontSize: 13,
    fontWeight: '500',
  },
});