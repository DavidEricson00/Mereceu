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
  RewardSummary,
} from '@/schemas/reward/reward-response.schema';

interface RewardCardProps {
  reward: RewardSummary;
  onPress: () => void;
  onRefreshImage?: () => Promise<string | null>;
}

export function RewardCard({
  reward,
  onPress,
  onRefreshImage,
}: RewardCardProps) {
  const type = REWARD_TYPES[reward.type];

  const remaining = getRemainingRedemptions(reward);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        !reward.active && styles.inactiveCard,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes de ${reward.name}`}
    >
      <RemoteImage
        imageUrl={reward.imageUrl}
        height={145}
        onRefreshUrl={onRefreshImage}
      />

      <View style={styles.typeRow}>
        <Ionicons
          name={type.icon}
          size={18}
          color={Colors.primary}
        />

        <Text style={styles.type}>
          {type.label}
        </Text>
      </View>

      <Text style={styles.name}>
        {reward.name}
      </Text>

      {Boolean(reward.description) && (
        <Text
          style={styles.description}
          numberOfLines={2}
        >
          {reward.description}
        </Text>
      )}

      <View style={styles.infoRow}>
        <Ionicons
          name="star-outline"
          size={20}
          color="#986900"
        />

        <Text style={styles.points}>
          {reward.costPoints}{' '}
          {reward.costPoints === 1
            ? 'ponto'
            : 'pontos'}
        </Text>
      </View>

      <View style={styles.infoRow}>
        <Ionicons
          name="cube-outline"
          size={18}
          color={Colors.textGray}
        />

        <Text
          style={[
            styles.infoText,
            remaining === 0 && styles.unavailable,
          ]}
        >
          {remaining === null
            ? 'Sem limite de resgates'
            : remaining === 0
              ? 'Limite de resgates atingido'
              : remaining === 1
                ? 'Resta 1 resgate'
                : `Restam ${remaining} resgates`}
        </Text>
      </View>

      <View style={styles.footer}>
        <View
          style={[
            styles.status,
            reward.active
              ? styles.activeStatus
              : styles.inactiveStatus,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              reward.active
                ? styles.activeText
                : styles.inactiveText,
            ]}
          >
            {reward.active ? 'Ativa' : 'Inativa'}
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
  inactiveCard: {
    backgroundColor: '#F5F5F5',
    borderColor: '#D0D5DD',
  },
  pressed: {
    opacity: 0.85,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  type: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  name: {
    color: Colors.textDark,
    fontSize: 19,
    fontWeight: '700',
  },
  description: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  points: {
    color: '#986900',
    fontSize: 16,
    fontWeight: '700',
  },
  infoText: {
    color: Colors.textGray,
    fontSize: 13,
    flexShrink: 1,
  },
  unavailable: {
    color: '#B42318',
    fontWeight: '600',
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
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  activeStatus: {
    backgroundColor: '#E8F5E9',
  },
  inactiveStatus: {
    backgroundColor: '#E4E7EC',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  activeText: {
    color: '#216E39',
  },
  inactiveText: {
    color: '#475467',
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