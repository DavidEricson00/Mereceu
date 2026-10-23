import { logger } from '@config/logger.js';
import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { AppError } from '@errors/app-error.js';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';

import { Prisma } from '@/generated/prisma/client.js';

export function errorHandler(
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof AppError) {
    logger.warn(
      {
        err: error,
        path: req.path,
      },
      error.message,
    );

    return res.status(error.statusCode).json({
      success: false,
      code: error.code,
      message: error.message,
      details: error.details ?? null,
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    logger.warn(
      {
        err: error,
        code: error.code,
        meta: error.meta,
        path: req.path,
      },
      'Prisma known request error',
    );

    if (error.code === 'P2002') {
      return res.status(HTTP_STATUS.CONFLICT).json({
        success: false,
        code: ERROR_CODES.CONFLICT,
        message: 'Um registro com esses dados já existe.',
        details: null,
      });
    }

    if (error.code === 'P2003') {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        code: ERROR_CODES.INVALID_INPUT,
        message:
          'Não foi possível realizar a operação devido a uma referência inválida.',
        details: null,
      });
    }

    if (error.code === 'P2025') {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: 'Recurso não encontrado.',
        details: null,
      });
    }
  }

  if (error instanceof multer.MulterError) {
    logger.warn(
      {
        err: error,
        path: req.path,
      },
      error.message,
    );

    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        code: ERROR_CODES.INVALID_INPUT,
        message: 'Arquivo acima do limite de 5 MB.',
        details: null,
      });
    }

    return res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      code: ERROR_CODES.INVALID_INPUT,
      message: error.message,
      details: null,
    });
  }

  logger.error(
    {
      err: error,
      path: req.path,
    },
    'Unhandled error',
  );

  return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    success: false,
    code: ERROR_CODES.INTERNAL_SERVER_ERROR,
    message: 'Internal server error',
    details: null,
  });
}
