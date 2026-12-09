import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { REWARD_TYPES } from '@/constants/rewards';
import {
  Colors,
  IconSize,
  Radius,
  Spacing,
  TouchTarget,
} from '@/constants/theme';
import {
  rewardTypeSchema,
  type RewardType,
} from '@/schemas/reward/reward-enums.schema';

interface RewardTypePickerProps {
  value: RewardType | '';
  onChange: (value: RewardType) => void;
  disabled?: boolean;
}

export function RewardTypePicker({
  value,
  onChange,
  disabled = false,
}: RewardTypePickerProps) {
  return (
    <View style={styles.wrapper}>
      <AppText variant="label" color="textDark">
        Tipo de recompensa *
      </AppText>

      <View style={styles.container}>
        {rewardTypeSchema.options.map((type) => {
          const presentation = REWARD_TYPES[type];
          const selected = value === type;

          return (
            <Pressable
              key={type}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityLabel={presentation.label}
              accessibilityState={{
                checked: selected,
                disabled,
              }}
              onPress={() => onChange(type)}
              style={({ pressed }) => [
                styles.option,
                selected && styles.selectedOption,
                disabled && styles.disabledOption,
                pressed && !disabled && styles.pressedOption,
              ]}
            >
              <Ionicons
                name={presentation.icon}
                size={IconSize.sm}
                color={selected ? Colors.onPrimary : Colors.primary}
              />

              <AppText
                variant="caption"
                color={selected ? 'onPrimary' : 'textDark'}
                style={styles.optionLabel}
              >
                {presentation.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.xs,
  },
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: TouchTarget.min,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  selectedOption: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  disabledOption: {
    opacity: 0.5,
  },
  pressedOption: {
    opacity: 0.85,
  },
  optionLabel: {
    fontWeight: '600',
  },
});
