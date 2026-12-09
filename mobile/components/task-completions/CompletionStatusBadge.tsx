import { Badge, type BadgeTone } from '@/components/ui';
import { TASK_COMPLETION_STATUS_INFO } from '@/constants/task-completions';
import { COMPLETION_STATUS_ICONS } from '@/constants/theme';
import type { TaskCompletionStatus } from '@/schemas/task-completion/task-completion-enums.schema';

interface CompletionStatusBadgeProps {
  status: TaskCompletionStatus;
}

const TONE_MAP: Record<TaskCompletionStatus, BadgeTone> = {
  EM_ANALISE: 'warning',
  APROVADA: 'success',
  RECUSADA: 'danger',
};

export function CompletionStatusBadge({ status }: CompletionStatusBadgeProps) {
  const info = TASK_COMPLETION_STATUS_INFO[status];

  return (
    <Badge
      label={info.label}
      tone={TONE_MAP[status]}
      icon={COMPLETION_STATUS_ICONS[status]}
    />
  );
}
