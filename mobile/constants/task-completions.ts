import { Colors } from '@/constants/colors';
import type { TaskCompletionStatus } from '@/schemas/task-completion/task-completion-enums.schema';

interface CompletionStatusInfo {
  label: string;
  color: string;
  backgroundColor: string;
  borderColor: string;
}

export const TASK_COMPLETION_STATUS_INFO: Record<
  TaskCompletionStatus,
  CompletionStatusInfo
> = {
  EM_ANALISE: {
    label: 'Aguardando aprovação',
    color: Colors.warning,
    backgroundColor: Colors.warningSoft,
    borderColor: Colors.warningBorder,
  },
  APROVADA: {
    label: 'Aprovada',
    color: Colors.success,
    backgroundColor: Colors.successSoft,
    borderColor: Colors.successBorder,
  },
  RECUSADA: {
    label: 'Recusada',
    color: Colors.danger,
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.dangerBorder,
  },
};
