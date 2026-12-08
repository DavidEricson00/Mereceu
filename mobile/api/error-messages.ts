import { ERROR_CODES, type ErrorCode } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';

const DEFAULT_ERROR_MESSAGE = 'Ocorreu um erro inesperado. Tente novamente.';

const CODE_MESSAGES: Partial<Record<ErrorCode, string>> = {
  [ERROR_CODES.NETWORK_ERROR]:
    'Sem conexão com a internet. Verifique sua rede e tente novamente.',
  [ERROR_CODES.TIMEOUT]:
    'O servidor demorou para responder. Tente novamente em instantes.',
  [ERROR_CODES.UNAUTHORIZED]:
    'Sua sessão expirou. Entre novamente para continuar.',
  [ERROR_CODES.FORBIDDEN]:
    'Você não tem permissão para realizar esta ação.',
  [ERROR_CODES.NOT_FOUND]: 'O item solicitado não foi encontrado.',
  [ERROR_CODES.RESOURCE_NOT_FOUND]: 'O item solicitado não foi encontrado.',
  [ERROR_CODES.RESOURCE_ALREADY_EXISTS]: 'Este registro já existe.',
  [ERROR_CODES.FIELD_MISSING]: 'Preencha todos os campos obrigatórios.',
  [ERROR_CODES.SERVICE_UNAVAILABLE]:
    'Serviço temporariamente indisponível. Tente novamente em instantes.',
  [ERROR_CODES.INTERNAL_SERVER_ERROR]:
    'Algo deu errado no servidor. Tente novamente em instantes.',
  [ERROR_CODES.TASK_NOT_OPEN]:
    'Esta tarefa não está mais aberta para envio.',
  [ERROR_CODES.TASK_EXPIRED]: 'O prazo desta tarefa já passou.',
  [ERROR_CODES.TASK_PROOF_REQUIRED]:
    'Esta tarefa exige uma foto de comprovação.',
  [ERROR_CODES.TASK_PROOF_NOT_ALLOWED]:
    'Esta tarefa não aceita foto de comprovação.',
  [ERROR_CODES.TASK_IN_REVIEW_NOT_EDITABLE]:
    'Não é possível editar uma tarefa enquanto ela está em análise.',
  [ERROR_CODES.TASK_IN_REVIEW_NOT_DELETABLE]:
    'Não é possível excluir uma tarefa enquanto ela está em análise.',
  [ERROR_CODES.TASK_CLOSED_NOT_EDITABLE]:
    'Esta tarefa já foi concluída e não pode ser editada.',
  [ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW]:
    'Este envio não está mais aguardando análise.',
  [ERROR_CODES.TASK_COMPLETION_NOT_OWNER]:
    'Você só pode cancelar os seus próprios envios.',
  [ERROR_CODES.CHILD_NOT_IN_FAMILY]:
    'A criança não faz mais parte desta família.',
};

function getConflictMessage(rawMessage: string): string {
  const normalized = rawMessage.toLowerCase();

  if (normalized.includes('saldo')) {
    return 'Pontos insuficientes para este resgate.';
  }

  if (normalized.includes('limite')) {
    return 'O limite de resgates desta recompensa foi esgotado.';
  }

  if (normalized.includes('pendente')) {
    return 'Este resgate já foi processado por outro responsável.';
  }

  return rawMessage || 'Não foi possível concluir esta ação devido a um conflito.';
}

function getFirstFieldError(error: ApiError): string | null {
  const fieldErrors = error.details?.fieldErrors;

  if (fieldErrors) {
    for (const messages of Object.values(fieldErrors)) {
      if (messages && messages.length > 0 && messages[0]) {
        return messages[0];
      }
    }
  }

  const formError = error.details?.formErrors?.[0];

  return formError ?? null;
}

export function getFriendlyApiErrorMessage(
  error: unknown,
  fallback = DEFAULT_ERROR_MESSAGE,
): string {
  if (!(error instanceof ApiError)) {
    if (error instanceof Error && error.message.trim().length > 0) {
      return error.message;
    }

    return fallback;
  }

  if (
    error.code === ERROR_CODES.NETWORK_ERROR ||
    error.code === ERROR_CODES.TIMEOUT
  ) {
    return CODE_MESSAGES[error.code] ?? fallback;
  }

  // Erro de validação client-side ou de formulário (inclui 401 INVALID_INPUT de senha atual incorreta)
  if (
    error.code === ERROR_CODES.VALIDATION_ERROR ||
    error.code === ERROR_CODES.INVALID_INPUT
  ) {
    const fieldError = getFirstFieldError(error);

    if (fieldError) {
      return fieldError;
    }

    return error.message || 'Verifique os dados informados e tente novamente.';
  }

  if (error.statusCode === 409 || error.code === ERROR_CODES.CONFLICT) {
    if (error.code !== ERROR_CODES.CONFLICT && CODE_MESSAGES[error.code]) {
      return CODE_MESSAGES[error.code]!;
    }

    return getConflictMessage(error.message);
  }

  if (CODE_MESSAGES[error.code]) {
    return CODE_MESSAGES[error.code]!;
  }

  if (error.statusCode === 400) {
    return getFirstFieldError(error) ?? error.message ?? 'Dados inválidos.';
  }

  if (error.statusCode === 401) {
    return CODE_MESSAGES[ERROR_CODES.UNAUTHORIZED]!;
  }

  if (error.statusCode === 403) {
    return CODE_MESSAGES[ERROR_CODES.FORBIDDEN]!;
  }

  if (error.statusCode === 404) {
    return error.message || CODE_MESSAGES[ERROR_CODES.RESOURCE_NOT_FOUND]!;
  }

  return error.message || fallback;
}
