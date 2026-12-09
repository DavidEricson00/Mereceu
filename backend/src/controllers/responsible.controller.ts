import type { NextFunction, Request, Response } from 'express';

import { HTTP_STATUS } from '@/constants/http-status.js';
import { SUCCESS_CODES } from '@/constants/success-codes.js';
import {
  deleteResponsible,
  updateResponsible,
  updateResponsiblePassword,
} from '@/services/responsible.service.js';
import { successResponse } from '@/utils/api-response.js';

export async function updateMe(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;

    const responsible = await updateResponsible(
      requesterId,
      req.body,
      req.file,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Responsável atualizado com sucesso.',
          responsible,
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

    await deleteResponsible(requesterId);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.DELETED,
          'Responsável deletado com sucesso.',
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function updateMyPassword(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;

    await updateResponsiblePassword(requesterId, req.body);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(SUCCESS_CODES.UPDATED, 'Senha atualizada com sucesso.'),
      );
  } catch (error) {
    next(error);
  }
}
