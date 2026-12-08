import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { RemoteImage } from '@/components/RemoteImage';
import { AppText, Badge, Card, PointsBadge } from '@/components/ui';
import { REWARD_TYPES } from '@/constants/rewards';
import {
  APP_ICONS,
  Colors,
  IconSize,
  REWARD_TYPE_ICONS,
  Spacing,
} from '@/constants/theme';
import type { RewardSummary } from '@/schemas/reward/reward-response.schema';
import { getRemainingRedemptions } from '@/utils/rewardForm';

interface RewardCardProps {
  reward: RewardSummary;
  onPress: () => void;
  onRefreshImage?: () => Promise<string | null>;
  childPoints?: number | null;
}

export function RewardCard({
  reward,
  onPress,
  onRefreshImage,
  childPoints,
}: RewardCardProps) {
  const type = REWARD_TYPES[reward.type];
  const remaining = getRemainingRedemptions(reward);
  const missingPoints =
    typeof childPoints === 'number' && childPoints < reward.costPoints
      ? reward.costPoints - childPoints
      : null;

  return (
    <Pressable
      style={({ pressed }) => [pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes de ${reward.name}`}
    >
      <Card
        variant={reward.active ? 'default' : 'subtle'}
        style={[styles.card, !reward.active && styles.inactiveCard]}
      >
        {reward.imageUrl ? (
          <RemoteImage
            imageUrl={reward.imageUrl}
            height={148}
            onRefreshUrl={onRefreshImage}
          />
        ) : null}

        <View style={styles.topRow}>
          <View style={styles.typeRow}>
            <Ionicons
              name={REWARD_TYPE_ICONS[reward.type]}
              size={IconSize.sm}
              color={Colors.primary}
            />
            <AppText variant="label" color="primary">
              {type.label}
            </AppText>
          </View>

          <PointsBadge points={reward.costPoints} size="sm" />
        </View>

        <AppText variant="subtitle">{reward.name}</AppText>

        {reward.description ? (
          <AppText variant="body" color="textSecondary" numberOfLines={2}>
            {reward.description}
          </AppText>
        ) : null}

        <View style={styles.metaRow}>
          <Ionicons
            name="cube-outline"
            size={IconSize.xs}
            color={remaining === 0 ? Colors.danger : Colors.textGray}
          />
          <AppText
            variant="caption"
            color={remaining === 0 ? 'danger' : 'textGray'}
          >
            {remaining === null
              ? 'Resgates ilimitados'
              : remaining === 0
                ? 'Esgotado'
                : `${reward.redeemedQuantity}/${reward.redemptionLimit} resgatados (${remaining === 1 ? 'resta 1' : `restam ${remaining}`})`}
          </AppText>
        </View>

        {missingPoints !== null && reward.active && remaining !== 0 ? (
          <AppText variant="caption" color="goldDeep">
            Faltam {missingPoints}{' '}
            {missingPoints === 1 ? 'ponto' : 'pontos'} para resgatar
          </AppText>
        ) : null}

        <View style={styles.footer}>
          {!reward.active ? (
            <Badge label="Indisponível" tone="neutral" />
          ) : remaining === 0 ? (
            <Badge label="Esgotado" tone="danger" />
          ) : (
            <Badge label="Disponível" tone="success" />
          )}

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
  inactiveCard: {
    opacity: 0.78,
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
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
    flexShrink: 1,
  },
  metaRow: {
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
