import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import {
  TASK_COMPLETION_STATUS_INFO,
} from '@/constants/task-completions';

import type {
  TaskCompletionStatus,
} from '@/schemas/task-completion/task-completion-enums.schema';

interface CompletionStatusBadgeProps {
  status: TaskCompletionStatus;
}

const STATUS_ICONS = {
  EM_ANALISE: 'time-outline',
  APROVADA: 'checkmark-circle-outline',
  RECUSADA: 'close-circle-outline',
} as const;

export function CompletionStatusBadge({
  status,
}: CompletionStatusBadgeProps) {
  const info = TASK_COMPLETION_STATUS_INFO[status];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: info.backgroundColor,
        },
      ]}
    >
      <Ionicons
        name={STATUS_ICONS[status]}
        size={17}
        color={info.color}
      />

      <Text
        style={[
          styles.label,
          { color: info.color },
        ]}
      >
        {info.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});