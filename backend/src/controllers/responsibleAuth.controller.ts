import { HTTP_STATUS } from '@constants/http-status.js';
import { SUCCESS_CODES } from '@constants/success-codes.js';
import {
  loginResponsible,
  registerResponsible,
} from '@services/responsibleAuth.service.js';
import { successResponse } from '@utils/api-response.js';
import type { NextFunction, Request, Response } from 'express';

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const responsible = await registerResponsible(req.body, req.file);

    return res
      .status(HTTP_STATUS.CREATED)
      .json(
        successResponse(
          SUCCESS_CODES.CREATED,
          'Responsável cadastrado com sucesso.',
          responsible,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const responsible = await loginResponsible(req.body);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Login realizado com sucesso.',
          responsible,
        ),
      );
  } catch (error) {
    next(error);
  }
}
