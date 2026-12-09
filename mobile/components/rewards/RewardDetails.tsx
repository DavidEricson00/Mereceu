import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { RemoteImage } from '@/components/RemoteImage';
import { AppText, Badge, Button, Card } from '@/components/ui';
import { REWARD_TYPES } from '@/constants/rewards';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
} from '@/constants/theme';
import type { RewardResponse } from '@/schemas/reward/reward-response.schema';
import { getRemainingRedemptions } from '@/utils/rewardForm';

interface RewardDetailsProps {
  reward: RewardResponse;
  onRefreshImage: () => Promise<string | null>;
  onClose: () => void;
  onEdit?: () => void;
  onToggleActive?: () => void;
  onDelete?: () => void;
  disabled?: boolean;
}

export function RewardDetails({
  reward,
  onRefreshImage,
  onClose,
  onEdit,
  onToggleActive,
  onDelete,
  disabled = false,
}: RewardDetailsProps) {
  const type = REWARD_TYPES[reward.type];
  const remaining = getRemainingRedemptions(reward);

  return (
    <View style={styles.container}>
      <RemoteImage
        imageUrl={reward.imageUrl}
        height={210}
        onRefreshUrl={onRefreshImage}
      />

      <View style={styles.badgesRow}>
        <Badge label={type.label} tone="primary" icon={type.icon} />
        <Badge
          label={reward.active ? 'Ativa' : 'Inativa'}
          tone={reward.active ? 'success' : 'neutral'}
          icon={reward.active ? APP_ICONS.success : APP_ICONS.eyeOff}
        />
      </View>

      <AppText variant="title">{reward.name}</AppText>

      <Card variant="gold" style={styles.pointsCard}>
        <View style={styles.pointsIconCircle}>
          <Ionicons
            name={APP_ICONS.points}
            size={IconSize.lg}
            color={Colors.goldDark}
          />
        </View>
        <View style={styles.pointsContent}>
          <AppText variant="caption" color="goldDark">
            Custo da recompensa
          </AppText>
          <AppText variant="pointsMedium" color="goldDark">
            {reward.costPoints}{' '}
            {reward.costPoints === 1 ? 'ponto' : 'pontos'}
          </AppText>
        </View>
      </Card>

      <Card variant="elevated" style={styles.infoCard}>
        <View style={styles.infoItem}>
          <AppText variant="label" color="textDark">
            Descrição
          </AppText>
          <AppText variant="body" color="textSecondary">
            {reward.description || 'Nenhuma descrição informada.'}
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Ionicons
            name={APP_ICONS.rewards}
            size={IconSize.md}
            color={Colors.primary}
          />
          <View style={styles.infoRowText}>
            <AppText variant="caption" color="textGray">
              Disponibilidade
            </AppText>
            <AppText
              variant="bodySemiBold"
              color={remaining === 0 ? 'danger' : 'textDark'}
            >
              {remaining === null
                ? 'Resgates ilimitados'
                : remaining === 0
                  ? 'Esgotada (limite atingido)'
                  : remaining === 1
                    ? 'Resta 1 resgate'
                    : `Restam ${remaining} resgates`}
            </AppText>
            <AppText variant="caption" color="textGray">
              {reward.redemptionLimit === null
                ? `${reward.redeemedQuantity} já resgatado(s)`
                : `${reward.redeemedQuantity} de ${reward.redemptionLimit} utilizado(s)`}
            </AppText>
          </View>
        </View>

        {onToggleActive ? (
          <>
            <View style={styles.divider} />
            <AppText variant="caption" color="textGray">
              {reward.active
                ? 'Esta recompensa está visível na loja das crianças.'
                : 'Esta recompensa está oculta da loja das crianças.'}
            </AppText>
          </>
        ) : null}
      </Card>

      <View style={styles.actions}>
        {onEdit ? (
          <Button
            title="Editar recompensa"
            variant="primary"
            icon={APP_ICONS.edit}
            onPress={onEdit}
            disabled={disabled}
          />
        ) : null}

        {onToggleActive ? (
          <Button
            title={
              reward.active ? 'Desativar recompensa' : 'Ativar recompensa'
            }
            variant="secondary"
            icon={reward.active ? APP_ICONS.eyeOff : APP_ICONS.eye}
            onPress={onToggleActive}
            disabled={disabled}
          />
        ) : null}

        {onDelete ? (
          <Button
            title="Excluir recompensa"
            variant="danger"
            icon={APP_ICONS.trash}
            onPress={onDelete}
            disabled={disabled}
          />
        ) : null}

        <Button
          title="Voltar para a loja"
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
  pointsContent: {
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
    alignItems: 'flex-start',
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
