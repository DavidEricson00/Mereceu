import { Ionicons } from '@expo/vector-icons';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import { REWARD_TYPES } from '@/constants/rewards';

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
              pressed &&
                !disabled &&
                styles.pressedOption,
            ]}
          >
            <Ionicons
              name={presentation.icon}
              size={21}
              color={
                selected
                  ? Colors.primary
                  : Colors.textGray
              }
            />

            <Text
              style={[
                styles.optionLabel,
                selected && styles.selectedLabel,
              ]}
            >
              {presentation.label}
            </Text>

            {selected && (
              <Ionicons
                name="checkmark-circle"
                size={17}
                color={Colors.primary}
              />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: '#FFFFFF',
  },

  selectedOption: {
    borderColor: Colors.primary,
    backgroundColor: '#EAF1FF',
  },

  disabledOption: {
    opacity: 0.5,
  },

  pressedOption: {
    opacity: 0.75,
  },

  optionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textDark,
  },

  selectedLabel: {
    color: Colors.primary,
    fontWeight: '600',
  },
});