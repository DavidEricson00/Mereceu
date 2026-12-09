import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { RemoteImage } from '@/components/RemoteImage';
import { AppText, Badge, Button, Card } from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
  TASK_STATUS_ICONS,
} from '@/constants/theme';
import { TASK_CATEGORIES, TASK_STATUS_LABELS } from '@/constants/tasks';
import type { TaskResponse } from '@/schemas/task/task-response.schema';
import { isTaskExpired } from '@/utils/taskCompletion';
import { formatTaskDate } from '@/utils/taskForm';

interface TaskDetailsProps {
  task: TaskResponse;
  onRefreshImage: () => Promise<string | null>;
  onClose: () => void;
  onEdit?: () => void;
  onReopen?: () => void;
  onDelete?: () => void;
  disabled?: boolean;
}

const STATUS_TONE = {
  ABERTA: 'primary',
  EM_ANALISE: 'gold',
  FECHADA: 'success',
} as const;

export function TaskDetails({
  task,
  onRefreshImage,
  onClose,
  onEdit,
  onReopen,
  onDelete,
  disabled = false,
}: TaskDetailsProps) {
  const category = TASK_CATEGORIES[task.category];
  const expired = task.status === 'ABERTA' && isTaskExpired(task.dueDate);

  return (
    <View style={styles.container}>
      <RemoteImage
        imageUrl={task.imageUrl}
        height={210}
        onRefreshUrl={onRefreshImage}
      />

      <View style={styles.badgesRow}>
        <Badge
          label={category.label}
          tone="primary"
          icon={category.icon}
        />
        <Badge
          label={expired ? 'Expirada' : TASK_STATUS_LABELS[task.status]}
          tone={expired ? 'danger' : STATUS_TONE[task.status]}
          icon={expired ? APP_ICONS.clock : TASK_STATUS_ICONS[task.status]}
        />
      </View>

      <AppText variant="title">{task.title}</AppText>

      <Card variant="gold" style={styles.pointsCard}>
        <View style={styles.pointsIconCircle}>
          <Ionicons
            name={APP_ICONS.points}
            size={IconSize.lg}
            color={Colors.goldDark}
          />
        </View>
        <View style={styles.pointsText}>
          <AppText variant="caption" color="goldDark">
            Recompensa ao concluir
          </AppText>
          <AppText variant="pointsMedium" color="goldDark">
            {task.points} {task.points === 1 ? 'ponto' : 'pontos'}
          </AppText>
        </View>
      </Card>

      <Card variant="elevated" style={styles.infoCard}>
        <View style={styles.infoItem}>
          <AppText variant="label" color="textDark">
            Descrição
          </AppText>
          <AppText variant="body" color="textSecondary">
            {task.description || 'Nenhuma descrição informada.'}
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Ionicons
            name={APP_ICONS.calendar}
            size={IconSize.md}
            color={expired ? Colors.danger : Colors.primary}
          />
          <View style={styles.infoRowText}>
            <AppText variant="caption" color="textGray">
              Data limite
            </AppText>
            <AppText
              variant="bodySemiBold"
              color={expired ? 'danger' : 'textDark'}
            >
              {task.dueDate
                ? expired
                  ? `${formatTaskDate(task.dueDate)} (prazo encerrado)`
                  : formatTaskDate(task.dueDate)
                : 'Sem prazo definido'}
            </AppText>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Ionicons
            name={APP_ICONS.camera}
            size={IconSize.md}
            color={Colors.primary}
          />
          <View style={styles.infoRowText}>
            <AppText variant="caption" color="textGray">
              Comprovação
            </AppText>
            <AppText variant="bodySemiBold">
              {task.requiredProof
                ? 'Foto obrigatória ao concluir'
                : 'Foto não obrigatória'}
            </AppText>
          </View>
        </View>
      </Card>

      <View style={styles.actions}>
        {onReopen ? (
          <Button
            title="Reabrir tarefa"
            variant="primary"
            icon={APP_ICONS.refresh}
            haptic
            onPress={onReopen}
            disabled={disabled}
          />
        ) : null}

        {onEdit ? (
          <Button
            title="Editar tarefa"
            variant="primary"
            icon={APP_ICONS.edit}
            onPress={onEdit}
            disabled={disabled}
          />
        ) : null}

        {onDelete ? (
          <Button
            title="Excluir tarefa"
            variant="danger"
            icon={APP_ICONS.trash}
            onPress={onDelete}
            disabled={disabled}
          />
        ) : null}

        <Button
          title="Voltar para tarefas"
          variant="ghost"
          onPress={onClose}
          disabled={disabled}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  pointsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  pointsIconCircle: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointsText: {
    flex: 1,
    gap: 2,
  },
  infoCard: {
    gap: Spacing.md,
  },
  infoItem: {
    gap: Spacing.xxs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  infoRowText: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
  },
  actions: {
    gap: Spacing.sm,
  },
});
