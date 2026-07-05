import type { SuccessCode } from '../constants/success-codes.js';

export function successResponse<T>(
  code: SuccessCode,
  message: string,
  data?: T,
) {
  return {
    success: true,
    code,
    message,
    data: data ?? null,
  };
}
