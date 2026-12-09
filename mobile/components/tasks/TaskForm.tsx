import { useIsFocused } from '@react-navigation/native';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import { ImageUploadField } from '@/components/ImageUploadField';
import { TaskCategoryPicker } from '@/components/tasks/TaskCategoryPicker';
import {
  AppText,
  Button,
  Card,
  ConfirmDialog,
  Input,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Radius, Spacing } from '@/constants/theme';
import { useScreenBack } from '@/hooks/use-screen-back';
import { createTaskSchema } from '@/schemas/task/create-task.schema';
import type { TaskResponse } from '@/schemas/task/task-response.schema';
import { createTask, getTaskById, updateTask } from '@/services/taskService';
import type { UploadImage } from '@/types/upload';
import {
  EMPTY_TASK_FORM,
  buildTaskChanges,
  formatTaskDate,
  formToCreateInput,
  hasTaskFormChanges,
  taskToFormValues,
  type TaskFormValues,
} from '@/utils/taskForm';

interface TaskFormProps {
  familyId: string;
  task?: TaskResponse;
  onCancel: () => void;
  onSaved: (task: TaskResponse) => void;
}

export function TaskForm({
  familyId,
  task,
  onCancel,
  onSaved,
}: TaskFormProps) {
  const toast = useToast();
  const isEditing = Boolean(task);

  const [values, setValues] = useState<TaskFormValues>(() =>
    task ? taskToFormValues(task) : { ...EMPTY_TASK_FORM },
  );
  const [image, setImage] = useState<UploadImage | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickingImage, setPickingImage] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [discardDialogVisible, setDiscardDialogVisible] = useState(false);

  const savingRef = useRef(false);
  const isFocused = useIsFocused();

  const hasChanges = task
    ? hasTaskFormChanges(task, values, image !== null, removeImage)
    : true;

  const canSave = !saving && !pickingImage && hasChanges;

  function changeField<K extends keyof TaskFormValues>(
    field: K,
    value: TaskFormValues[K],
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrorMessage(null);
  }

  function handleCancel() {
    if (savingRef.current || pickingImage) {
      return;
    }

    const hasDraft = task
      ? hasChanges
      : JSON.stringify(values) !== JSON.stringify(EMPTY_TASK_FORM) ||
        image !== null;

    if (!hasDraft) {
      onCancel();
      return;
    }

    setDiscardDialogVisible(true);
  }

  useScreenBack({
    enabled: isFocused,
    onBack: handleCancel,
    accessibilityLabel: 'Voltar do formulário de tarefa',
  });

  async function handleSave() {
    if (
      savingRef.current ||
      pickingImage ||
      !hasChanges ||
      !familyId
    ) {
      return;
    }

    setErrorMessage(null);

    let payload;

    try {
      const dueDateUnchanged =
        Boolean(task) &&
        values.dueDate.trim() === formatTaskDate(task?.dueDate ?? null);
      payload = formToCreateInput(values, {
        allowPastDueDate: dueDateUnchanged,
      });

      const validation = createTaskSchema.safeParse(payload);
      if (!validation.success) {
        setErrorMessage(
          validation.error.issues[0]?.message ??
            'Confira os campos informados.',
        );
        return;
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Confira os campos informados.',
      );
      return;
    }

    savingRef.current = true;
    setSaving(true);

    let savedTask: TaskResponse;

    try {
      if (task) {
        const changes = buildTaskChanges(task, values, removeImage);
        savedTask = await updateTask(
          familyId,
          task.id,
          changes,
          image ?? undefined,
        );
      } else {
        savedTask = await createTask(familyId, payload, image ?? undefined);
      }
    } catch (error) {
      setErrorMessage(getFriendlyApiErrorMessage(error));
      return;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }

    toast.success(
      isEditing
        ? 'Tarefa atualizada com sucesso!'
        : 'Tarefa criada com sucesso!',
    );

    onSaved(savedTask);
  }

  return (
    <>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerBlock}>
            <AppText variant="title">
              {isEditing ? 'Editar tarefa' : 'Nova tarefa'}
            </AppText>
            <AppText variant="body" color="textSecondary">
              {isEditing
                ? 'Atualize as informações da tarefa.'
                : 'Preencha os dados para criar uma tarefa divertida.'}
            </AppText>
          </View>

          <ImageUploadField
            image={image}
            existingImageUrl={task?.imageUrl}
            removeExistingImage={removeImage}
            disabled={saving}
            onChange={setImage}
            onRemoveExistingImage={setRemoveImage}
            onPickingChange={setPickingImage}
            onRefreshExistingImage={
              task
                ? async () => {
                    const updated = await getTaskById(familyId, task.id);
                    return updated.imageUrl;
                  }
                : undefined
            }
          />

          <Input
            label="Título *"
            value={values.title}
            onChangeText={(value) => changeField('title', value)}
            placeholder="Ex.: Arrumar o quarto"
            maxLength={100}
            editable={!saving}
            helperText={`${values.title.length}/100 caracteres`}
          />

          <Input
            label="Descrição (opcional)"
            value={values.description}
            onChangeText={(value) => changeField('description', value)}
            placeholder="Descreva o que deve ser feito"
            maxLength={500}
            multiline
            editable={!saving}
            helperText={`${values.description.length}/500 caracteres`}
          />

          <TaskCategoryPicker
            value={values.category}
            onChange={(category) => changeField('category', category)}
            disabled={saving}
          />

          <Input
            label="Pontos *"
            value={values.points}
            onChangeText={(value) => changeField('points', value)}
            keyboardType="number-pad"
            placeholder="Ex.: 20"
            icon={APP_ICONS.points}
            editable={!saving}
            helperText="Informe um número inteiro maior que zero."
          />

          <View style={styles.dateField}>
            <Input
              label="Data limite (opcional)"
              value={values.dueDate}
              onChangeText={(value) => {
                const digits = value.replace(/\D/g, '').slice(0, 8);
                let formatted = digits;

                if (digits.length > 4) {
                  formatted =
                    `${digits.slice(0, 2)}/` +
                    `${digits.slice(2, 4)}/` +
                    digits.slice(4);
                } else if (digits.length > 2) {
                  formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
                }

                changeField('dueDate', formatted);
              }}
              keyboardType="number-pad"
              placeholder="DD/MM/AAAA"
              icon={APP_ICONS.calendar}
              maxLength={10}
              editable={!saving}
              helperText="Deixe vazio para uma tarefa sem prazo."
            />

            {values.dueDate ? (
              <Button
                title="Limpar data limite"
                variant="ghost"
                size="sm"
                disabled={saving}
                onPress={() => changeField('dueDate', '')}
              />
            ) : null}
          </View>

          <Card variant="elevated" style={styles.proofCard}>
            <View style={styles.proofText}>
              <AppText variant="bodySemiBold">Exigir foto de comprovação</AppText>
              <AppText variant="caption" color="textGray">
                A criança precisará enviar uma foto ao marcar a tarefa como concluída.
              </AppText>
            </View>

            <Switch
              value={values.requiredProof}
              onValueChange={(value) => changeField('requiredProof', value)}
              disabled={saving}
              trackColor={{
                false: Colors.border,
                true: Colors.primarySoft,
              }}
              thumbColor={values.requiredProof ? Colors.primary : Colors.surface}
            />
          </Card>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <AppText variant="caption" color="danger">
                {errorMessage}
              </AppText>
            </View>
          ) : null}

          {isEditing && !hasChanges ? (
            <AppText variant="caption" color="textGray" style={styles.centerText}>
              Nenhuma alteração realizada.
            </AppText>
          ) : null}

          <View style={styles.actions}>
            <Button
              title={isEditing ? 'Salvar alterações' : 'Criar tarefa'}
              variant="primary"
              disabled={!canSave}
              loading={saving}
              haptic
              onPress={() => void handleSave()}
            />

            <Button
              title="Cancelar"
              variant="ghost"
              disabled={saving || pickingImage}
              onPress={handleCancel}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={discardDialogVisible}
        title="Descartar alterações?"
        message="As alterações não salvas serão perdidas."
        confirmLabel="Descartar"
        cancelLabel="Continuar editando"
        tone="danger"
        onCancel={() => setDiscardDialogVisible(false)}
        onConfirm={() => {
          setDiscardDialogVisible(false);
          onCancel();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.md,
  },
  headerBlock: {
    gap: Spacing.xxs,
  },
  dateField: {
    gap: Spacing.xxs,
  },
  proofCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  proofText: {
    flex: 1,
    gap: Spacing.xxs,
  },
  errorBox: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.md,
  },
  centerText: {
    textAlign: 'center',
  },
  actions: {
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
});
