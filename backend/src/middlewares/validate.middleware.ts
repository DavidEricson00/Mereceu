import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { AppError } from '@errors/app-error.js';
import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

type ValidateSource = 'body' | 'params' | 'query';

export function validate<T>(
  schema: ZodType<T>,
  source: ValidateSource = 'body',
) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);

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

    if (source !== 'query') {
      req[source] = result.data;
    }

    return next();
  };
}
