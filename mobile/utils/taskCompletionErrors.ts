import { ERROR_CODES } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';

import type {
  TaskStatus,
} from '@/schemas/task/task-enums.schema';

export type CompletionAction =
  | 'submit'
  | 'cancel'
  | 'approve'
  | 'reject';

export function getTaskCompletionErrorMessage(
  error: unknown,
  action: CompletionAction,
  taskStatus?: TaskStatus,
): string {
  const apiError = ApiError.from(error);

  switch (apiError.code) {
    case ERROR_CODES.TASK_NOT_OPEN:
      if (taskStatus === 'FECHADA') {
        return 'Esta tarefa já foi concluída e aprovada.';
      }

      if (taskStatus === 'EM_ANALISE') {
        return 'Esta tarefa já foi enviada e está aguardando aprovação.';
      }

      return 'Esta tarefa não está mais aberta para envio.';

    case ERROR_CODES.TASK_EXPIRED:
      return 'O prazo para concluir esta tarefa já encerrou.';

    case ERROR_CODES.TASK_PROOF_REQUIRED:
      return 'É necessário enviar uma foto de comprovação.';

    case ERROR_CODES.TASK_PROOF_NOT_ALLOWED:
      return 'Esta tarefa não permite foto de comprovação.';

    case ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW:
      if (action === 'cancel') {
        return 'Não é possível cancelar. Sua conclusão não está mais em análise.';
      }

      return 'Esta conclusão já foi processada ou cancelada.';

    case ERROR_CODES.TASK_COMPLETION_NOT_OWNER:
      return 'Você só pode cancelar seus próprios envios.';

    case ERROR_CODES.CHILD_NOT_IN_FAMILY:
      return 'A criança não pertence mais a esta família.';
  }

  if (apiError.statusCode === 404) {
    return action === 'submit'
      ? 'A tarefa não está mais disponível.'
      : 'A conclusão não está mais disponível. Ela pode ter sido cancelada.';
  }

  if (apiError.statusCode === 409) {
    return 'Os dados foram alterados. Consulte a situação atual antes de tentar novamente.';
  }

  if (apiError.statusCode === 403) {
    return 'Você não tem permissão para realizar esta ação.';
  }

  return apiError.displayMessage;
}

export function shouldRefreshAfterCompletionError(
  error: unknown,
): boolean {
  const apiError = ApiError.from(error);

  return (
    apiError.statusCode === 409 ||
    apiError.statusCode === 404 ||
    apiError.statusCode === 403 ||
    apiError.isNetworkError
  );
}