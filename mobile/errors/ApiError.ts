import type { ApiErrorDetails } from '@/api/types';
import { ERROR_CODES, type ErrorCode } from '@/constants/error-codes';

export class ApiError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly statusCode: number,
    public readonly details: ApiErrorDetails | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  private static readonly DEFAULT_MESSAGES: Partial<Record<ErrorCode, string>> = {
    [ERROR_CODES.NETWORK_ERROR]: 'Não foi possível conectar ao servidor. Verifique sua internet.',
    [ERROR_CODES.TIMEOUT]: 'O servidor demorou muito para responder. Tente novamente.',
    [ERROR_CODES.UNAUTHORIZED]: 'Sessão expirada. Faça login novamente.',
    [ERROR_CODES.FORBIDDEN]: 'Você não tem permissão para essa ação.',
    [ERROR_CODES.RESOURCE_NOT_FOUND]: 'Recurso não encontrado.',
    [ERROR_CODES.INTERNAL_SERVER_ERROR]: 'Erro interno do servidor. Tente novamente mais tarde.',
    [ERROR_CODES.UNKNOWN_ERROR]: 'Ocorreu um erro inesperado.',
  };

  get fieldErrors(): Record<string, string[]> {
    return this.details?.fieldErrors ?? {};
  }

  fieldError(field: string): string | undefined {
    return this.fieldErrors[field]?.[0];
  }

  get hasFieldErrors(): boolean {
    return Object.keys(this.fieldErrors).length > 0;
  }

  get displayMessage(): string {
    return this.message || ApiError.DEFAULT_MESSAGES[this.code] || 'Ocorreu um erro inesperado.';
  }

  get isUnauthorized(): boolean {
    return this.code === ERROR_CODES.UNAUTHORIZED;
  }

  get isNetworkError(): boolean {
    return this.code === ERROR_CODES.NETWORK_ERROR || this.code === ERROR_CODES.TIMEOUT;
  }

  static from(error: unknown): ApiError {
    if (error instanceof ApiError) return error;

    if (error instanceof Error) {
      return new ApiError(ERROR_CODES.UNKNOWN_ERROR, error.message, 0, null);
    }

    return new ApiError(ERROR_CODES.UNKNOWN_ERROR, 'Ocorreu um erro inesperado.', 0, null);
  }
}
