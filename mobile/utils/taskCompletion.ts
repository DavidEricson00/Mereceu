import type {
  TaskResponse,
} from '@/schemas/task/task-response.schema';

import type {
  TaskCompletionResponse,
} from '@/schemas/task-completion/task-completion-response.schema';

export function isTaskExpired(
  dueDate: Date | null,
  now = Date.now(),
): boolean {
  return (
    dueDate !== null &&
    dueDate.getTime() < now
  );
}

export function getLatestTaskCompletion(
  completions: TaskCompletionResponse[],
  taskId: string,
): TaskCompletionResponse | null {
  const matching = completions
    .filter(
      (completion) =>
        completion.taskId === taskId,
    )
    .sort(
      (first, second) =>
        second.completedAt.getTime() -
        first.completedAt.getTime(),
    );

  return matching[0] ?? null;
}

export function getSubmissionBlockedReason(
  task: TaskResponse,
  completion: TaskCompletionResponse | null,
  now = Date.now(),
): string | null {
  if (completion?.status === 'APROVADA') {
    return 'Você já concluiu esta tarefa e recebeu os pontos.';
  }

  if (completion?.status === 'EM_ANALISE') {
    return 'Sua conclusão está aguardando aprovação.';
  }

  if (task.status === 'FECHADA') {
    return 'Esta tarefa já foi concluída e aprovada.';
  }

  if (task.status === 'EM_ANALISE') {
    return 'Esta tarefa está aguardando análise.';
  }

  if (isTaskExpired(task.dueDate, now)) {
    return 'O prazo para concluir esta tarefa já encerrou.';
  }

  if (task.status !== 'ABERTA') {
    return 'Esta tarefa não está disponível para conclusão.';
  }

  return null;
}

export function canCancelTaskCompletion(
  completion: TaskCompletionResponse | null,
  childId: string,
): boolean {
  return (
    completion !== null &&
    completion.childId === childId &&
    completion.status === 'EM_ANALISE'
  );
}