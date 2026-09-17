import { HTTP_STATUS } from '@constants/http-status.js';
import { SUCCESS_CODES } from '@constants/success-codes.js';
import { successResponse } from '@utils/api-response.js';
import type { NextFunction, Request, Response } from 'express';

import {
  deleteChild,
  regenerateChildLoginCode,
  updateChild,
} from '../services/child.service.js';


export async function updateMe(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;

    const child = await updateChild(requesterId, req.body);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Criança atualizada com sucesso.',
          child,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function deleteMe(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;

    await deleteChild(requesterId);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.DELETED,
          'Criança deletada com sucesso.',
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function regenerateMyLoginCode(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;

    const newLoginCode = await regenerateChildLoginCode(requesterId);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Código de acesso regenerado com sucesso.',
          { loginCode: newLoginCode },
        ),
      );
  } catch (error) {
    next(error);
  }
}
