import type { ErrorCode } from '../constants/error-codes.js';
import type { HttpStatus } from '../constants/http-status.js';

export class AppError extends Error {
  constructor(
    public statusCode: HttpStatus,
    public code: ErrorCode,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}
