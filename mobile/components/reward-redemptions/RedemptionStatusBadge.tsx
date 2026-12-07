import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  REWARD_REDEMPTION_STATUSES,
} from '@/constants/reward-redemptions';

import type {
  RewardRedemptionStatus,
} from '@/schemas/reward-redemption/reward-redemption-enums.schema';

interface RedemptionStatusBadgeProps {
  status: RewardRedemptionStatus;
}

export function RedemptionStatusBadge({
  status,
}: RedemptionStatusBadgeProps) {
  const info =
    REWARD_REDEMPTION_STATUSES[status];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor:
            info.backgroundColor,
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: info.color },
        ]}
      >
        {info.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },

  text: {
    fontSize: 12,
    fontWeight: '700',
  },
});