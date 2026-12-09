import type { z } from 'zod';

import { ERROR_CODES } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';

export function validateInput<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    const flattened = result.error.flatten();

    const fieldErrors = flattened.fieldErrors as Record<string, string[]>;

    const firstFieldError = Object.values(fieldErrors)
      .flat()
      .find(Boolean);

    throw new ApiError(
      ERROR_CODES.VALIDATION_ERROR,
      firstFieldError ?? 'Dados inválidos.',
      0,
      {
        formErrors: flattened.formErrors,
        fieldErrors,
      },
    );
  }

  return result.data;
}

export function parseResponse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    console.error('[parseResponse] Resposta do backend não bate com o schema esperado:', result.error);

    throw new ApiError(
      ERROR_CODES.UNKNOWN_ERROR,
      'Resposta inesperada do servidor.',
      0,
      null,
    );
  }

  return result.data;
}
