import { Ionicons } from '@expo/vector-icons';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';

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
  const unavailable =
    disabled ||
    isProcessing ||
    blockedReason !== null;

  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [
          styles.button,

          unavailable &&
            styles.disabledButton,

          pressed &&
            !unavailable &&
            styles.pressed,
        ]}
        onPress={onPress}
        disabled={unavailable}
        accessibilityRole="button"
        accessibilityLabel="Resgatar recompensa"
        accessibilityState={{
          disabled: unavailable,
          busy: isProcessing,
        }}
      >
        {isProcessing ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Ionicons
            name="gift-outline"
            size={21}
            color="#FFFFFF"
          />
        )}

        <Text style={styles.buttonText}>
          {isProcessing
            ? 'Solicitando resgate...'
            : 'Resgatar'}
        </Text>
      </Pressable>

      {blockedReason && (
        <Text style={styles.warning}>
          {blockedReason}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },

  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    padding: 14,
    borderRadius: 28,
    gap: 8,
  },

  disabledButton: {
    opacity: 0.5,
  },

  pressed: {
    opacity: 0.85,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  warning: {
    color: '#B42318',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});