
import { useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  ImageUploadField,
} from '@/components/ImageUploadField';

import {
  TaskCategoryPicker,
} from '@/components/tasks/TaskCategoryPicker';

import { Colors } from '@/constants/colors';
import { ApiError } from '@/errors/ApiError';

import {
  createTaskSchema,
} from '@/schemas/task/create-task.schema';

import type {
  TaskResponse,
} from '@/schemas/task/task-response.schema';

import {
  createTask,
  updateTask,
  getTaskById,
} from '@/services/taskService';

import type { UploadImage } from '@/types/upload';

import {
  EMPTY_TASK_FORM,
  buildTaskChanges,
  formToCreateInput,
  hasTaskFormChanges,
  taskToFormValues,
  type TaskFormValues,
} from '@/utils/taskForm';

import { useIsFocused } from '@react-navigation/native';

import { useScreenBack } from '@/hooks/use-screen-back';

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
  const isEditing = Boolean(task);

  const [values, setValues] =
    useState<TaskFormValues>(() =>
      task
        ? taskToFormValues(task)
        : { ...EMPTY_TASK_FORM },
    );

  const [image, setImage] =
    useState<UploadImage | null>(null);

  const [removeImage, setRemoveImage] =
    useState(false);

  const [saving, setSaving] = useState(false);

  const [pickingImage, setPickingImage] =
  useState(false);

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const savingRef = useRef(false);

  const isFocused = useIsFocused();

  const hasChanges = task
    ? hasTaskFormChanges(
        task,
        values,
        image !== null,
        removeImage,
      )
    : true;

  const canSave =
  !saving && !pickingImage && hasChanges;

  function changeField<
    K extends keyof TaskFormValues,
  >(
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
        : JSON.stringify(values) !==
            JSON.stringify(EMPTY_TASK_FORM) ||
          image !== null;

      if (!hasDraft) {
        onCancel();
        return;
      }

      Alert.alert(
        'Descartar alterações?',
        'As alterações não salvas serão perdidas.',
        [
          {
            text: 'Continuar editando',
            style: 'cancel',
          },
          {
            text: 'Descartar',
            style: 'destructive',
            onPress: onCancel,
          },
        ],
      );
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
      payload = formToCreateInput(values);

      const validation =
        createTaskSchema.safeParse(payload);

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
        const changes = buildTaskChanges(
          task,
          values,
          removeImage,
        );

        savedTask = await updateTask(
          familyId,
          task.id,
          changes,
          image ?? undefined,
        );
      } else {
        savedTask = await createTask(
          familyId,
          payload,
          image ?? undefined,
        );
      }
    } catch (error) {
      const apiError = ApiError.from(error);

      setErrorMessage(apiError.displayMessage);

      return;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }

    Alert.alert(
      'Sucesso',
      isEditing
        ? 'Tarefa atualizada com sucesso.'
        : 'Tarefa criada com sucesso.',
    );

    onSaved(savedTask);
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : undefined
      }
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>
          {isEditing
            ? 'Editar tarefa'
            : 'Nova tarefa'}
        </Text>

        <Text style={styles.subtitle}>
          {isEditing
            ? 'Atualize as informações da tarefa.'
            : 'Preencha as informações da nova tarefa.'}
        </Text>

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
                  const updated = await getTaskById(
                    familyId,
                    task.id,
                  );

                  return updated.imageUrl;
                }
              : undefined
          }
        />

        <View style={styles.field}>
          <Text style={styles.label}>
            Título *
          </Text>

          <TextInput
            style={styles.input}
            value={values.title}
            onChangeText={(value) =>
              changeField('title', value)
            }
            placeholder="Ex.: Arrumar o quarto"
            placeholderTextColor={Colors.textGray}
            maxLength={100}
            editable={!saving}
          />

          <Text style={styles.counter}>
            {values.title.length}/100
          </Text>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>
            Descrição (opcional)
          </Text>

          <TextInput
            style={[
              styles.input,
              styles.multiline,
            ]}
            value={values.description}
            onChangeText={(value) =>
              changeField('description', value)
            }
            placeholder="Descreva o que deve ser feito"
            placeholderTextColor={Colors.textGray}
            maxLength={500}
            multiline
            textAlignVertical="top"
            editable={!saving}
          />

          <Text style={styles.counter}>
            {values.description.length}/500
          </Text>
        </View>

        <TaskCategoryPicker
          value={values.category}
          onChange={(category) =>
            changeField('category', category)
          }
          disabled={saving}
        />

        <View style={styles.field}>
          <Text style={styles.label}>
            Pontos *
          </Text>

          <TextInput
            style={styles.input}
            value={values.points}
            onChangeText={(value) =>
              changeField('points', value)
            }
            keyboardType="number-pad"
            placeholder="Ex.: 20"
            placeholderTextColor={Colors.textGray}
            editable={!saving}
          />

          <Text style={styles.hint}>
            Informe um número inteiro maior que zero.
          </Text>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>
            Data limite (opcional)
          </Text>

          <TextInput
            style={styles.input}
            value={values.dueDate}
            onChangeText={(value) => {
              const digits = value
                .replace(/\D/g, '')
                .slice(0, 8);

              let formatted = digits;

              if (digits.length > 4) {
                formatted =
                  `${digits.slice(0, 2)}/` +
                  `${digits.slice(2, 4)}/` +
                  digits.slice(4);
              } else if (digits.length > 2) {
                formatted =
                  `${digits.slice(0, 2)}/` +
                  digits.slice(2);
              }

              changeField('dueDate', formatted);
            }}
            keyboardType="number-pad"
            placeholder="DD/MM/AAAA"
            placeholderTextColor={Colors.textGray}
            maxLength={10}
            editable={!saving}
          />

          {Boolean(values.dueDate) && (
            <Pressable
              onPress={() =>
                changeField('dueDate', '')
              }
              disabled={saving}
            >
              <Text style={styles.link}>
                Limpar data limite
              </Text>
            </Pressable>
          )}

          <Text style={styles.hint}>
            Deixe vazio para uma tarefa sem prazo.
          </Text>
        </View>

        <View style={styles.proofCard}>
          <View style={styles.proofText}>
            <Text style={styles.label}>
              Exigir comprovação
            </Text>

            <Text style={styles.hint}>
              A criança deverá apresentar uma
              comprovação ao concluir a tarefa.
            </Text>
          </View>

          <Switch
            value={values.requiredProof}
            onValueChange={(value) =>
              changeField('requiredProof', value)
            }
            disabled={saving}
            trackColor={{
              false: Colors.border,
              true: '#A9C7FF',
            }}
            thumbColor={
              values.requiredProof
                ? Colors.primary
                : '#FFFFFF'
            }
          />
        </View>

        {errorMessage && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {errorMessage}
            </Text>
          </View>
        )}

        {isEditing && !hasChanges && (
          <Text style={styles.hint}>
            Nenhuma alteração realizada.
          </Text>
        )}

        <Pressable
          style={[
            styles.primaryButton,
            !canSave && styles.disabledButton,
          ]}
          disabled={!canSave}
          onPress={() => void handleSave()}
          accessibilityRole="button"
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>
              {isEditing
                ? 'Salvar alterações'
                : 'Criar tarefa'}
            </Text>
          )}
        </Pressable>

        <Pressable
          style={styles.cancelButton}
          onPress={handleCancel}
          disabled={saving || pickingImage}
          accessibilityRole="button"
        >
          <Text style={styles.cancelText}>
            Cancelar
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 24,
    paddingBottom: 48,
    gap: 20,
  },
  heading: {
    color: Colors.textDark,
    fontSize: 25,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.textGray,
    fontSize: 14,
    marginTop: -12,
  },
  field: {
    gap: 8,
  },
  label: {
    color: Colors.textDark,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: Colors.textDark,
    fontSize: 15,
  },
  multiline: {
    minHeight: 110,
  },
  counter: {
    textAlign: 'right',
    fontSize: 12,
    color: Colors.textGray,
  },
  hint: {
    color: Colors.textGray,
    fontSize: 12,
    lineHeight: 18,
  },
  link: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  proofCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 12,
  },
  proofText: {
    flex: 1,
    gap: 5,
  },
  errorBox: {
    backgroundColor: '#FFF1F0',
    borderRadius: 12,
    padding: 14,
  },
  errorText: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.5,
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: {
    color: Colors.textGray,
    fontSize: 15,
    fontWeight: '600',
  },
});
