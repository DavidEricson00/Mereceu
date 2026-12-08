
import { Ionicons } from '@expo/vector-icons';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { RemoteImage } from '@/components/RemoteImage';
import { Colors } from '@/constants/colors';

import {
  TASK_CATEGORIES,
  TASK_STATUS_LABELS,
} from '@/constants/tasks';

import type {
  TaskResponse,
} from '@/schemas/task/task-response.schema';

import { formatTaskDate } from '@/utils/taskForm';

interface TaskDetailsProps {
  task: TaskResponse;
  onRefreshImage: () => Promise<string | null>;
  onClose: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  disabled?: boolean;
}

export function TaskDetails({
  task,
  onRefreshImage,
  onClose,
  onEdit,
  onDelete,
  disabled = false,
}: TaskDetailsProps) {
  const category = TASK_CATEGORIES[task.category];

  return (
    <View style={styles.container}>
      <RemoteImage
        imageUrl={task.imageUrl}
        height={210}
        onRefreshUrl={onRefreshImage}
      />

      <View style={styles.categoryRow}>
        <Ionicons
          name={category.icon}
          size={20}
          color={Colors.primary}
        />

        <Text style={styles.category}>
          {category.label}
        </Text>
      </View>

      <Text style={styles.title}>
        {task.title}
      </Text>

      <View style={styles.pointsCard}>
        <Ionicons
          name="star-outline"
          size={28}
          color="#986900"
        />

        <Text style={styles.points}>
          {task.points}{' '}
          {task.points === 1 ? 'ponto' : 'pontos'}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>
          Descrição
        </Text>

        <Text style={styles.value}>
          {task.description ||
            'Nenhuma descrição informada.'}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>
          Data limite
        </Text>

        <Text style={styles.value}>
          {task.dueDate
            ? formatTaskDate(task.dueDate)
            : 'Sem prazo definido'}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>
          Comprovação
        </Text>

        <Text style={styles.value}>
          {task.requiredProof
            ? 'Comprovação obrigatória'
            : 'Comprovação não obrigatória'}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>
          Status
        </Text>

        <Text style={styles.value}>
          {TASK_STATUS_LABELS[task.status]}
        </Text>
      </View>

      {onEdit && (
        <Pressable
          style={[
            styles.primaryButton,
            disabled && styles.disabled,
          ]}
          onPress={onEdit}
          disabled={disabled}
        >
          <Ionicons
            name="create-outline"
            size={20}
            color="#FFFFFF"
          />

          <Text style={styles.primaryText}>
            Editar tarefa
          </Text>
        </Pressable>
      )}

      {onDelete && (
        <Pressable
          style={[
            styles.deleteButton,
            disabled && styles.disabled,
          ]}
          onPress={onDelete}
          disabled={disabled}
        >
          <Ionicons
            name="trash-outline"
            size={20}
            color="#B42318"
          />

          <Text style={styles.deleteText}>
            Excluir tarefa
          </Text>
        </Pressable>
      )}

      <Pressable
        style={styles.closeButton}
        onPress={onClose}
        disabled={disabled}
      >
        <Text style={styles.closeText}>
          Voltar para tarefas
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  category: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    color: Colors.textDark,
    fontSize: 25,
    fontWeight: '700',
  },
  pointsCard: {
    backgroundColor: '#FFF5D6',
    padding: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  points: {
    color: '#986900',
    fontSize: 23,
    fontWeight: '700',
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 16,
    gap: 7,
  },
  label: {
    color: Colors.textDark,
    fontSize: 14,
    fontWeight: '700',
  },
  value: {
    color: Colors.textGray,
    fontSize: 15,
    lineHeight: 22,
  },
  primaryButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    padding: 15,
    borderRadius: 28,
    gap: 8,
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  deleteButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: '#B42318',
    borderWidth: 1,
    borderRadius: 28,
    padding: 14,
    gap: 8,
  },
  deleteText: {
    color: '#B42318',
    fontWeight: '600',
    fontSize: 15,
  },
  closeButton: {
    alignItems: 'center',
    padding: 12,
  },
  closeText: {
    color: Colors.textGray,
    fontSize: 14,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.5,
  },
});