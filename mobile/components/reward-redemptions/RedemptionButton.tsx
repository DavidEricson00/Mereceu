import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { REWARD_TYPE_ICONS, Spacing } from '@/constants/theme';

interface RedemptionButtonProps {
  blockedReason: string | null;
  isProcessing?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function RedemptionButton({
  blockedReason,
  isProcessing = false,
  disabled = false,
  onPress,
}: RedemptionButtonProps) {
  const unavailable = disabled || isProcessing || blockedReason !== null;

  return (
    <View style={styles.container}>
      <Button
        title={isProcessing ? 'Solicitando resgate...' : 'Resgatar recompensa'}
        icon={REWARD_TYPE_ICONS.ITEM}
        variant="gold"
        size="lg"
        fullWidth
        loading={isProcessing}
        disabled={unavailable}
        haptic
        onPress={onPress}
      />

      {blockedReason ? (
        <AppText variant="caption" color="danger" style={styles.warning}>
          {blockedReason}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  warning: {
    textAlign: 'center',
  },
});
