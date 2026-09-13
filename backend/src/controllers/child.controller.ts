import { HTTP_STATUS } from '@constants/http-status.js';
import { SUCCESS_CODES } from '@constants/success-codes.js';
import { successResponse } from '@utils/api-response.js';
import type { NextFunction, Request, Response } from 'express';

import {
  listChildrenInFamily,
  getChildInFamily,
} from '../services/child.service.js';

export async function listChildren(
  req: Request<{ familyId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;
    const { familyId } = req.params;

    const children = await listChildrenInFamily(familyId, requesterId);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Crianças listadas com sucesso.',
          children,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function getChild(
  req: Request<{ familyId: string; childId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;
    const { familyId, childId } = req.params;

    const child = await getChildInFamily(
      familyId,
      childId,
      requesterId,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Criança encontrada.',
          child,
        ),
      );
  } catch (error) {
    next(error);
  }
}
