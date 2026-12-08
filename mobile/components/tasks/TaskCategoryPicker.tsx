import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import {
  Colors,
  IconSize,
  Radius,
  Spacing,
  TouchTarget,
} from '@/constants/theme';
import { TASK_CATEGORIES } from '@/constants/tasks';
import {
  taskCategorySchema,
  type TaskCategory,
} from '@/schemas/task/task-enums.schema';

interface TaskCategoryPickerProps {
  value: TaskCategory | '';
  onChange: (category: TaskCategory) => void;
  disabled?: boolean;
}

export function TaskCategoryPicker({
  value,
  onChange,
  disabled = false,
}: TaskCategoryPickerProps) {
  return (
    <View style={styles.container}>
      <AppText variant="label" color="textDark">
        Categoria *
      </AppText>

      <View style={styles.options}>
        {taskCategorySchema.options.map((category) => {
          const selected = value === category;
          const info = TASK_CATEGORIES[category];

          return (
            <Pressable
              key={category}
              disabled={disabled}
              onPress={() => onChange(category)}
              accessibilityRole="radio"
              accessibilityState={{
                checked: selected,
                disabled,
              }}
              style={[styles.option, selected && styles.selected]}
            >
              <Ionicons
                name={info.icon}
                size={IconSize.sm}
                color={selected ? Colors.onPrimary : Colors.primary}
              />

              <AppText
                variant="caption"
                color={selected ? 'onPrimary' : 'textDark'}
                style={styles.optionText}
              >
                {info.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  options: {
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
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
  },
  selected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  optionText: {
    fontWeight: '600',
  },
});
