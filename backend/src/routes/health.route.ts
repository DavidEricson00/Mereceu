
import prisma from '@config/prisma.js';
import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { SUCCESS_CODES } from '@constants/success-codes.js';
import { AppError } from '@errors/app-error.js';
import { successResponse } from '@utils/api-response.js';
import { Router } from 'express';

const healthRouter = Router();

healthRouter.get('/', async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return res.status(HTTP_STATUS.OK).json(
      successResponse(
        SUCCESS_CODES.HEALTH_CHECK_OK,
        'Serviço operacional',
        {
          database: 'connected',
        },
      ),
    );
  } catch {
    return next(
      new AppError(
        HTTP_STATUS.SERVICE_UNAVAILABLE,
        ERROR_CODES.SERVICE_UNAVAILABLE,
        'Banco de dados indisponível',
      ),
    );
  }
});

export default healthRouter;
