import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { AppError } from '@errors/app-error.js';
import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

export function validate<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return next(
        new AppError(
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.INVALID_INPUT,
          'Dados inválidos.',
          result.error.flatten(),
        ),
      );
    }

    req.body = result.data;

    return next();
  };
}
