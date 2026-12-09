import { ApiError } from '@/errors/ApiError';

export type RedemptionAction =
  | 'request'
  | 'approve'
  | 'reject';

export function getRewardRedemptionErrorMessage(
  error: unknown,
  action: RedemptionAction,
): string {
  const apiError = ApiError.from(error);

  if (apiError.statusCode === 403) {
    return 'Você não possui permissão para realizar esta operação.';
  }

  if (apiError.statusCode === 404) {
    return action === 'request'
      ? 'Esta recompensa não está mais disponível.'
      : 'Este resgate não foi encontrado.';
  }

  if (apiError.statusCode === 409) {
    if (action === 'request') {
      return apiError.displayMessage;
    }

    return 'Este resgate não está mais pendente. Ele pode ter sido aprovado ou recusado por outro responsável.';
  }

  if (apiError.isNetworkError) {
    return 'Não foi possível confirmar o resultado da operação. Atualize os dados antes de tentar novamente.';
  }

  return apiError.displayMessage;
}

export function shouldRefreshAfterRedemptionError(
  error: unknown,
): boolean {
  const apiError = ApiError.from(error);

  return (
    apiError.statusCode === 403 ||
    apiError.statusCode === 404 ||
    apiError.statusCode === 409 ||
    apiError.isNetworkError
  );
}