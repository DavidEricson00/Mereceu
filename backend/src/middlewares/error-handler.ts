import { AppError } from '@errors/app-error.js';
import type { NextFunction, Request, Response } from 'express';

import { logger } from '@/config/logger.js';

export function errorHandler(
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof AppError) {
    logger.warn({ err: error, path: req.path }, error.message);

    return res.status(error.statusCode).json({
      success: false,
      code: error.code,
      message: error.message,
      details: error.details ?? null,
    });
  }

  logger.error({ err: error, path: req.path }, 'Unhandled error');

  return res.status(500).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Internal server error',
    details: null,
  });
}
