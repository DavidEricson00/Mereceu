import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { AppError } from '@errors/app-error.js';
import type { NextFunction, Request, Response } from 'express';

export function notFound(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  next(
    new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      `Rota ${req.method} ${req.originalUrl} não encontrada.`,
    ),
  );
}
