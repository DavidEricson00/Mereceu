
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
  TaskListItem,
} from '@/hooks/use-family-tasks';

import { formatTaskDate } from '@/utils/taskForm';

interface TaskCardProps {
  task: TaskListItem;
  onPress: () => void;
  onRefreshImage?: () => Promise<string | null>;
}

export function TaskCard({
  task,
  onPress,
  onRefreshImage,
}: TaskCardProps) {
  const category = TASK_CATEGORIES[task.category];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes de ${task.title}`}
    >
      <RemoteImage
        imageUrl={task.imageUrl}
        height={145}
        onRefreshUrl={onRefreshImage}
      />

      <View style={styles.categoryRow}>
        <Ionicons
          name={category.icon}
          size={17}
          color={Colors.primary}
        />

        <Text style={styles.category}>
          {category.label}
        </Text>
      </View>

      <Text style={styles.title}>
        {task.title}
      </Text>

      {Boolean(task.description) && (
        <Text
          style={styles.description}
          numberOfLines={2}
        >
          {task.description}
        </Text>
      )}

      <View style={styles.metadata}>
        <View style={styles.infoRow}>
          <Ionicons
            name="star-outline"
            size={18}
            color="#986900"
          />

          <Text style={styles.points}>
            {task.points}{' '}
            {task.points === 1 ? 'ponto' : 'pontos'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name="calendar-outline"
            size={17}
            color={Colors.textGray}
          />

          <Text style={styles.infoText}>
            {task.dueDate
              ? formatTaskDate(task.dueDate)
              : 'Sem prazo'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name={
              task.requiredProof
                ? 'camera-outline'
                : 'checkmark-circle-outline'
            }
            size={17}
            color={Colors.textGray}
          />

          <Text style={styles.infoText}>
            {task.requiredProof
              ? 'Exige comprovação'
              : 'Sem comprovação obrigatória'}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.status}>
          <Text style={styles.statusText}>
            {TASK_STATUS_LABELS[task.status]}
          </Text>
        </View>

        <View style={styles.details}>
          <Text style={styles.detailsText}>
            Ver detalhes
          </Text>

          <Ionicons
            name="chevron-forward"
            size={18}
            color={Colors.primary}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 10,
  },
  pressed: {
    opacity: 0.85,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  category: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  title: {
    color: Colors.textDark,
    fontSize: 19,
    fontWeight: '700',
  },
  description: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 20,
  },
  metadata: {
    gap: 9,
    marginVertical: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  points: {
    color: '#986900',
    fontSize: 15,
    fontWeight: '700',
  },
  infoText: {
    color: Colors.textGray,
    fontSize: 13,
    flexShrink: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#E8EDF8',
    paddingTop: 12,
  },
  status: {
    backgroundColor: '#F0F4FF',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: {
    color: Colors.textDark,
    fontSize: 12,
    fontWeight: '600',
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailsText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
});
