/**
 * Espelha 1:1 os códigos definidos em backend/src/constants/error-codes.ts.
 * Se o backend adicionar um novo código, adicione aqui também.
 */
export const API_ERROR_CODES = {
  INVALID_INPUT: 'INVALID_INPUT',
  FIELD_MISSING: 'FIELD_MISSING',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
} as const;

/**
 * Códigos que só existem no client — não vêm do backend, são gerados
 * localmente quando a requisição nem chega a ter uma resposta HTTP.
 */
export const CLIENT_ERROR_CODES = {
  NETWORK_ERROR: 'NETWORK_ERROR', // sem conexão / servidor não respondeu
  TIMEOUT: 'TIMEOUT',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR', // falha de parse do Zod no client
} as const;

export const ERROR_CODES = {
  ...API_ERROR_CODES,
  ...CLIENT_ERROR_CODES,
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

