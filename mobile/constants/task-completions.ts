import type {
  TaskCompletionStatus,
} from '@/schemas/task-completion/task-completion-enums.schema';

interface CompletionStatusInfo {
  label: string;
  color: string;
  backgroundColor: string;
}

export const TASK_COMPLETION_STATUS_INFO: Record<
  TaskCompletionStatus,
  CompletionStatusInfo
> = {
  EM_ANALISE: {
    label: 'Aguardando aprovação',
    color: '#986900',
    backgroundColor: '#FFF5D6',
  },

  APROVADA: {
    label: 'Aprovada',
    color: '#166534',
    backgroundColor: '#DCFCE7',
  },

  RECUSADA: {
    label: 'Recusada',
    color: '#B42318',
    backgroundColor: '#FFF1F0',
  },
};