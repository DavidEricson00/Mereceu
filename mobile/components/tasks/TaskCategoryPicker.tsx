
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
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
      <Text style={styles.label}>Categoria *</Text>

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
              style={[
                styles.option,
                selected && styles.selected,
              ]}
            >
              <Ionicons
                name={info.icon}
                size={18}
                color={
                  selected
                    ? '#FFFFFF'
                    : Colors.primary
                }
              />

              <Text
                style={[
                  styles.optionText,
                  selected && styles.selectedText,
                ]}
              >
                {info.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  label: {
    color: Colors.textDark,
    fontSize: 14,
    fontWeight: '600',
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  selected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  optionText: {
    color: Colors.textDark,
    fontSize: 13,
    fontWeight: '500',
  },
  selectedText: {
    color: '#FFFFFF',
  },
});
