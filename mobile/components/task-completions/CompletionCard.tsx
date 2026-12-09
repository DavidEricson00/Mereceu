import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  Card,
  PointsBadge,
} from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
} from '@/constants/theme';
import type {
  TaskCompletionResponse,
} from '@/schemas/task-completion/task-completion-response.schema';

import { CompletionProof } from './CompletionProof';
import { CompletionStatusBadge } from './CompletionStatusBadge';

interface CompletionCardProps {
  completion: TaskCompletionResponse;
  showChild?: boolean;
  disabled?: boolean;
  isProcessing?: boolean;

  onRefreshProof: () => Promise<string | null>;
  onRefreshChildPhoto?: () => Promise<string | null>;

  onApprove?: () => void;
  onReject?: () => void;
  onCancel?: () => void;
}

function formatDate(date: Date): string {
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CompletionCard({
  completion,
  showChild = false,
  disabled = false,
  isProcessing = false,
  onRefreshProof,
  onRefreshChildPhoto,
  onApprove,
  onReject,
  onCancel,
}: CompletionCardProps) {
  const pending = completion.status === 'EM_ANALISE';
  const approved = completion.status === 'APROVADA';
  const rejected = completion.status === 'RECUSADA';
  const actionsDisabled = disabled || isProcessing;

  return (
    <Card variant="elevated" style={styles.card}>
      {showChild ? (
        <View style={styles.childRow}>
          <Avatar
            name={completion.child.name}
            uri={completion.child.photoUrl}
            onRefreshUrl={onRefreshChildPhoto}
            size={48}
          />

          <View style={styles.childInfo}>
            <AppText variant="bodySemiBold" numberOfLines={1}>
              {completion.child.name}
            </AppText>
            <AppText variant="caption" color="textGray" numberOfLines={1}>
              @{completion.child.username}
            </AppText>
          </View>
        </View>
      ) : null}

      <View style={styles.topRow}>
        <CompletionStatusBadge status={completion.status} />
        <PointsBadge
          points={completion.taskPoints}
          prefix={approved ? '+' : undefined}
          size="md"
        />
      </View>

      <View style={styles.titleBlock}>
        <AppText variant="subtitle">{completion.taskTitle}</AppText>
        {completion.taskId === null ? (
          <AppText variant="caption" color="textGray">
            Tarefa excluída
          </AppText>
        ) : null}
      </View>

      <View style={styles.metaGroup}>
        <View style={styles.infoRow}>
          <Ionicons
            name={APP_ICONS.calendar}
            size={IconSize.sm}
            color={Colors.textGray}
          />
          <AppText variant="caption" color="textGray" style={styles.metaText}>
            Enviada em {formatDate(completion.completedAt)}
          </AppText>
        </View>

        {completion.reviewedAt ? (
          <View style={styles.infoRow}>
            <Ionicons
              name={APP_ICONS.clock}
              size={IconSize.sm}
              color={Colors.textGray}
            />
            <AppText variant="caption" color="textGray" style={styles.metaText}>
              Revisada em {formatDate(completion.reviewedAt)}
            </AppText>
          </View>
        ) : null}
      </View>

      <CompletionProof
        proofUrl={completion.proofUrl}
        onRefreshUrl={onRefreshProof}
      />

      {approved ? (
        <View style={styles.approvedBox}>
          <Ionicons
            name={APP_ICONS.success}
            size={IconSize.sm}
            color={Colors.success}
          />
          <AppText variant="caption" color="success" style={styles.feedbackText}>
            Parabéns! {completion.taskPoints}{' '}
            {completion.taskPoints === 1 ? 'ponto creditado.' : 'pontos creditados.'}
          </AppText>
        </View>
      ) : null}

      {rejected ? (
        <View style={styles.rejectedBox}>
          <View style={styles.infoRow}>
            <Ionicons
              name={APP_ICONS.error}
              size={IconSize.sm}
              color={Colors.danger}
            />
            <AppText variant="caption" color="danger" style={styles.feedbackText}>
              Nenhum ponto foi creditado.
            </AppText>
          </View>

          {completion.rejectionReason ? (
            <AppText variant="caption" color="danger" style={styles.reasonText}>
              Motivo: {completion.rejectionReason}
            </AppText>
          ) : null}
        </View>
      ) : null}

      {pending && onApprove && onReject ? (
        <View style={styles.actions}>
          <Button
            title="Recusar"
            variant="danger"
            icon={APP_ICONS.error}
            disabled={actionsDisabled}
            loading={isProcessing}
            onPress={onReject}
            style={styles.actionButton}
          />
          <Button
            title="Aprovar"
            variant="primary"
            icon={APP_ICONS.success}
            disabled={actionsDisabled}
            loading={isProcessing}
            haptic
            onPress={onApprove}
            style={styles.actionButton}
          />
        </View>
      ) : null}

      {pending && onCancel ? (
        <Button
          title="Cancelar envio"
          variant="danger"
          icon={APP_ICONS.error}
          disabled={actionsDisabled}
          loading={isProcessing}
          onPress={onCancel}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
  },
  childRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  childInfo: {
    flex: 1,
    gap: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  titleBlock: {
    gap: 2,
  },
  metaGroup: {
    gap: Spacing.xxs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  metaText: {
    flex: 1,
  },
  approvedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.successSoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.sm,
  },
  rejectedBox: {
    gap: Spacing.xxs,
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.sm,
  },
  feedbackText: {
    flex: 1,
  },
  reasonText: {
    paddingLeft: IconSize.sm + Spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  actionButton: {
    flex: 1,
  },
});
