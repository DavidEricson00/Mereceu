import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { RemoteImage } from '@/components/RemoteImage';
import { AppText, Badge, Card, PointsBadge } from '@/components/ui';
import { TASK_CATEGORIES, TASK_STATUS_LABELS } from '@/constants/tasks';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Spacing,
  TASK_CATEGORY_ICONS,
  TASK_STATUS_ICONS,
} from '@/constants/theme';
import type { TaskListItem } from '@/hooks/use-family-tasks';
import type { TaskStatus } from '@/schemas/task/task-enums.schema';
import { isTaskExpired } from '@/utils/taskCompletion';
import { formatTaskDate } from '@/utils/taskForm';

interface TaskCardProps {
  task: TaskListItem;
  onPress: () => void;
  onRefreshImage?: () => Promise<string | null>;
}

const STATUS_TONE: Record<TaskStatus, 'primary' | 'warning' | 'success'> = {
  ABERTA: 'primary',
  EM_ANALISE: 'warning',
  FECHADA: 'success',
};

export function TaskCard({ task, onPress, onRefreshImage }: TaskCardProps) {
  const category = TASK_CATEGORIES[task.category];
  const expired = task.status === 'ABERTA' && isTaskExpired(task.dueDate);

  return (
    <Pressable
      style={({ pressed }) => [pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes de ${task.title}`}
    >
      <Card style={styles.card}>
        {task.imageUrl ? (
          <RemoteImage
            imageUrl={task.imageUrl}
            height={148}
            onRefreshUrl={onRefreshImage}
          />
        ) : null}

        <View style={styles.topRow}>
          <View style={styles.categoryRow}>
            <Ionicons
              name={TASK_CATEGORY_ICONS[task.category]}
              size={IconSize.sm}
              color={Colors.primary}
            />
            <AppText variant="label" color="primary">
              {category.label}
            </AppText>
          </View>

          <PointsBadge points={task.points} prefix="+" size="sm" />
        </View>

        <AppText variant="subtitle">{task.title}</AppText>

        {task.description ? (
          <AppText variant="body" color="textSecondary" numberOfLines={2}>
            {task.description}
          </AppText>
        ) : null}

        <View style={styles.metadata}>
          <View style={styles.infoRow}>
            <Ionicons
              name={APP_ICONS.calendar}
              size={IconSize.xs}
              color={expired ? Colors.danger : Colors.textGray}
            />
            <AppText variant="caption" color={expired ? 'danger' : 'textGray'}>
              {task.dueDate
                ? expired
                  ? `${formatTaskDate(task.dueDate)} (expirada)`
                  : formatTaskDate(task.dueDate)
                : 'Sem prazo'}
            </AppText>
          </View>

          <View style={styles.infoRow}>
            <Ionicons
              name={task.requiredProof ? APP_ICONS.camera : APP_ICONS.tasks}
              size={IconSize.xs}
              color={Colors.textGray}
            />
            <AppText variant="caption" color="textGray">
              {task.requiredProof ? 'Exige foto' : 'Sem foto obrigatória'}
            </AppText>
          </View>
        </View>

        <View style={styles.footer}>
          <Badge
            label={expired ? 'Expirada' : TASK_STATUS_LABELS[task.status]}
            tone={expired ? 'danger' : STATUS_TONE[task.status]}
            icon={expired ? APP_ICONS.clock : TASK_STATUS_ICONS[task.status]}
          />

          <View style={styles.details}>
            <AppText variant="label" color="primary">
              Ver detalhes
            </AppText>
            <Ionicons
              name={APP_ICONS.chevronRight}
              size={IconSize.sm}
              color={Colors.primary}
            />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
  },
  pressed: {
    opacity: 0.84,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
    flexShrink: 1,
  },
  metadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
    paddingTop: Spacing.sm,
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
});
