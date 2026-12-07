import { Ionicons } from '@expo/vector-icons';
import { getRemainingRedemptions } from '@/utils/rewardForm';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { RemoteImage } from '@/components/RemoteImage';
import { Colors } from '@/constants/colors';
import { REWARD_TYPES } from '@/constants/rewards';

import type {
  RewardResponse,
} from '@/schemas/reward/reward-response.schema';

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

      <View style={styles.typeRow}>
        <Ionicons
          name={type.icon}
          size={20}
          color={Colors.primary}
        />

        <Text style={styles.type}>
          {type.label}
        </Text>
      </View>

      <Text style={styles.name}>
        {reward.name}
      </Text>

      <View style={styles.pointsCard}>
        <Ionicons
          name="star-outline"
          size={28}
          color="#986900"
        />

        <View style={styles.pointsContent}>
          <Text style={styles.pointsLabel}>
            Custo da recompensa
          </Text>

          <Text style={styles.points}>
            {reward.costPoints}{' '}
            {reward.costPoints === 1
              ? 'ponto'
              : 'pontos'}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>
          Descrição
        </Text>

        <Text style={styles.value}>
          {reward.description ||
            'Nenhuma descrição informada.'}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>
          Limite de resgates
        </Text>

        <Text style={styles.value}>
          {reward.redemptionLimit === null
            ? 'Sem limite'
            : reward.redemptionLimit}
        </Text>

        <Text style={styles.label}>
          Quantidade resgatada ou reservada
        </Text>

        <Text style={styles.value}>
          {reward.redeemedQuantity}
        </Text>

        <Text style={styles.label}>
          Disponibilidade
        </Text>

        <Text
          style={[
            styles.value,
            remaining === 0 &&
              styles.unavailable,
          ]}
        >
          {remaining === null
            ? 'Resgates ilimitados'
            : remaining === 0
              ? 'Limite de resgates atingido'
              : remaining === 1
                ? 'Resta 1 resgate'
                : `Restam ${remaining} resgates`}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>
          Situação
        </Text>

        <Text
          style={[
            styles.status,
            reward.active
              ? styles.activeText
              : styles.inactiveText,
          ]}
        >
          {reward.active ? 'Ativa' : 'Inativa'}
        </Text>

        {onToggleActive && (
          <Text style={styles.hint}>
            {reward.active
              ? 'Esta recompensa está visível na loja das crianças.'
              : 'Esta recompensa está oculta da loja das crianças.'}
          </Text>
        )}
      </View>

      {onEdit && (
        <Pressable
          style={[
            styles.primaryButton,
            disabled && styles.disabled,
          ]}
          onPress={onEdit}
          disabled={disabled}
          accessibilityRole="button"
        >
          <Ionicons
            name="create-outline"
            size={20}
            color="#FFFFFF"
          />

          <Text style={styles.primaryText}>
            Editar recompensa
          </Text>
        </Pressable>
      )}

      {onToggleActive && (
        <Pressable
          style={[
            styles.secondaryButton,
            disabled && styles.disabled,
          ]}
          onPress={onToggleActive}
          disabled={disabled}
          accessibilityRole="button"
        >
          <Ionicons
            name={
              reward.active
                ? 'eye-off-outline'
                : 'eye-outline'
            }
            size={20}
            color={Colors.primary}
          />

          <Text style={styles.secondaryText}>
            {reward.active
              ? 'Desativar recompensa'
              : 'Ativar recompensa'}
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
          accessibilityRole="button"
        >
          <Ionicons
            name="trash-outline"
            size={20}
            color="#B42318"
          />

          <Text style={styles.deleteText}>
            Excluir recompensa
          </Text>
        </Pressable>
      )}

      <Pressable
        style={styles.closeButton}
        onPress={onClose}
        disabled={disabled}
        accessibilityRole="button"
      >
        <Text style={styles.closeText}>
          Voltar para a loja
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  type: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  name: {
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
    gap: 12,
  },
  pointsContent: {
    flex: 1,
    gap: 4,
  },
  pointsLabel: {
    color: '#986900',
    fontSize: 13,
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
    gap: 8,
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
  hint: {
    color: Colors.textGray,
    fontSize: 13,
    lineHeight: 19,
  },
  unavailable: {
    color: '#B42318',
    fontWeight: '600',
  },
  status: {
    fontSize: 16,
    fontWeight: '700',
  },
  activeText: {
    color: '#216E39',
  },
  inactiveText: {
    color: '#475467',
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
  secondaryButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: Colors.primary,
    borderWidth: 1,
    borderRadius: 28,
    padding: 14,
    gap: 8,
  },
  secondaryText: {
    color: Colors.primary,
    fontSize: 15,
    fontWeight: '600',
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