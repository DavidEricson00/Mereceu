import { HTTP_STATUS } from '@constants/http-status.js';
import { SUCCESS_CODES } from '@constants/success-codes.js';
import { successResponse } from '@utils/api-response.js';
import type { NextFunction, Request, Response } from 'express';
import type { StringFormatParams } from 'zod/v4/core';

import {
  createFamily,
  joinFamilyByInviteCode,
  removeResponsibleFromFamily,
  addChildToFamily,
  removeChildFromFamily,
  listFamilyChildren,
  getFamilyChild,
  updateFamilyChild,
} from '../services/family.service.js';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const responsibleId = req.user.id;
    const family = await createFamily(req.body, responsibleId);

    return res
      .status(HTTP_STATUS.CREATED)
      .json(
        successResponse(
          SUCCESS_CODES.CREATED,
          'Família criada com sucesso.',
          family,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function join(req: Request, res: Response, next: NextFunction) {
  try {
    const responsibleId = req.user.id;
    const { inviteCode } = req.body;

    await joinFamilyByInviteCode(inviteCode, responsibleId);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Você entrou na família com sucesso.',
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function removeResponsible(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;
    const { familyId, responsibleIdToRemove } = req.params;

    await removeResponsibleFromFamily(
      familyId as string,
      responsibleIdToRemove as string,
      requesterId,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.DELETED,
          'Responsável removido da família.',
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function addChild(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;
    const { familyId } = req.params;
    const { childId } = req.body;

    await addChildToFamily(familyId as string, childId as string, requesterId);

    return res
      .status(HTTP_STATUS.CREATED)
      .json(
        successResponse(SUCCESS_CODES.UPDATED, 'Criança adicionada à família.'),
      );
  } catch (error) {
    next(error);
  }
}

export async function removeChild(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;
    const { familyId, childId } = req.params;

    await removeChildFromFamily(
      familyId as string,
      childId as string,
      requesterId,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(SUCCESS_CODES.DELETED, 'Criança removida da família.'),
      );
  } catch (error) {
    next(error);
  }
}

export async function listChildren(
  req: Request<{ familyId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;
    const { familyId } = req.params;

    const children = await listFamilyChildren(familyId, requesterId);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Crinças Listadas com sucesso',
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

    const child = await getFamilyChild(familyId, childId, requesterId);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(SUCCESS_CODES.FETCHED, 'Criança encontrada', child),
      );
  } catch (error) {
    next(error);
  }
}

export async function updateChild(
  req: Request<{ familyId: string; childId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const requesterId = req.user.id;
    const { familyId, childId } = req.params;
    const data = req.body;

    const child = await updateFamilyChild(familyId, childId, requesterId, data);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(SUCCESS_CODES.UPDATED, 'Criança Atualizada', child),
      );
  } catch (error) {
    next(error);
  }
}
