import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { RemoteImage } from '@/components/RemoteImage';
import {
  RedemptionStatusBadge,
} from '@/components/reward-redemptions/RedemptionStatusBadge';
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
  RewardRedemptionResponse,
} from '@/schemas/reward-redemption/reward-redemption-response.schema';

interface RedemptionCardProps {
  redemption: RewardRedemptionResponse;
  showChild?: boolean;
  rewardImageUrl?: string | null;
  onRefreshRewardImage?: () => Promise<string | null>;
  disabled?: boolean;
  isProcessing?: boolean;
  onRefreshChildPhoto?: () => Promise<string | null>;
  onApprove?: () => void;
  onReject?: () => void;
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

export function RedemptionCard({
  redemption,
  showChild = false,
  rewardImageUrl = null,
  onRefreshRewardImage,
  disabled = false,
  isProcessing = false,
  onRefreshChildPhoto,
  onApprove,
  onReject,
}: RedemptionCardProps) {
  const pending = redemption.status === 'PENDENTE';
  const actionsDisabled = disabled || isProcessing;
  const canReview = pending && Boolean(onApprove || onReject);

  return (
    <Card variant="elevated" style={styles.card}>
      {showChild ? (
        <View style={styles.childRow}>
          <Avatar
            name={redemption.child.name}
            uri={redemption.child.photoUrl}
            onRefreshUrl={onRefreshChildPhoto}
            size={48}
          />

          <View style={styles.childInfo}>
            <AppText variant="caption" color="textGray">
              Solicitado por
            </AppText>
            <AppText variant="bodySemiBold" numberOfLines={1}>
              {redemption.child.name}
            </AppText>
          </View>
        </View>
      ) : rewardImageUrl ? (
        <RemoteImage
          imageUrl={rewardImageUrl}
          height={120}
          onRefreshUrl={onRefreshRewardImage}
        />
      ) : (
        <View style={styles.rewardPlaceholder}>
          <Ionicons
            name={APP_ICONS.rewards}
            size={IconSize.xl}
            color={Colors.goldDark}
          />
        </View>
      )}

      <View style={styles.topRow}>
        <RedemptionStatusBadge status={redemption.status} />
        <PointsBadge points={redemption.costPoints} size="md" />
      </View>

      <View style={styles.titleBlock}>
        <AppText variant="subtitle">{redemption.rewardName}</AppText>

        {redemption.rewardId === null ? (
          <AppText variant="caption" color="textGray">
            Recompensa excluída da loja
          </AppText>
        ) : null}
      </View>

      <View style={styles.metaGroup}>
        <View style={styles.dateRow}>
          <Ionicons
            name={APP_ICONS.calendar}
            size={IconSize.sm}
            color={Colors.textGray}
          />
          <AppText variant="caption" color="textGray" style={styles.dateText}>
            Solicitado em {formatDate(redemption.createdAt)}
          </AppText>
        </View>

        {redemption.approvedAt ? (
          <View style={styles.dateRow}>
            <Ionicons
              name={APP_ICONS.clock}
              size={IconSize.sm}
              color={Colors.textGray}
            />
            <AppText variant="caption" color="textGray" style={styles.dateText}>
              Decisão em {formatDate(redemption.approvedAt)}
            </AppText>
          </View>
        ) : null}
      </View>

      {pending && !showChild ? (
        <View style={styles.pendingBox}>
          <Ionicons
            name={APP_ICONS.info}
            size={IconSize.sm}
            color={Colors.goldDark}
          />
          <AppText variant="caption" color="goldDark" style={styles.feedbackText}>
            Os pontos ficam reservados até o responsável decidir. Se ele recusar, voltam para você.
          </AppText>
        </View>
      ) : null}

      {redemption.status === 'APROVADO' ? (
        <View style={styles.approvedBox}>
          <Ionicons
            name={APP_ICONS.success}
            size={IconSize.sm}
            color={Colors.success}
          />
          <AppText variant="caption" color="success" style={styles.feedbackText}>
            Resgate aprovado! Aproveite sua recompensa.
          </AppText>
        </View>
      ) : null}

      {redemption.status === 'RECUSADO' ? (
        <View style={styles.rejectedBox}>
          <Ionicons
            name={APP_ICONS.error}
            size={IconSize.sm}
            color={Colors.danger}
          />
          <AppText variant="caption" color="danger" style={styles.feedbackText}>
            Resgate recusado. Os pontos foram devolvidos.
          </AppText>
        </View>
      ) : null}

      {canReview ? (
        <View style={styles.actions}>
          {onReject ? (
            <Button
              title="Recusar"
              variant="danger"
              icon={APP_ICONS.error}
              disabled={actionsDisabled}
              loading={isProcessing}
              onPress={onReject}
              style={styles.actionButton}
            />
          ) : null}

          {onApprove ? (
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
          ) : null}
        </View>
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
  rewardPlaceholder: {
    height: 112,
    backgroundColor: Colors.goldSoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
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
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  dateText: {
    flex: 1,
  },
  pendingBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
    backgroundColor: Colors.goldSoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.sm,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.sm,
  },
  feedbackText: {
    flex: 1,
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
