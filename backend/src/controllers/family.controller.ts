import type { NextFunction, Request, Response } from 'express';
import { getAuthenticatedUser } from '@/utils/getAuthenticatedUser.js';
import { successResponse } from '@/utils/api-response.js';
import { SUCCESS_CODES } from '@/constants/success-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import {
  createFamily,
  joinFamilyByInviteCode,
  removeResponsibleFromFamily,
  addChildToFamily,
  removeChildFromFamily,
} from '../services/family.service.js';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: responsibleId } = getAuthenticatedUser(req);
    const family = await createFamily(req.body, responsibleId);

    return res
      .status(HTTP_STATUS.CREATED)
      .json(successResponse(SUCCESS_CODES.CREATED, 'Família criada com sucesso.', family));
  } catch (error) {
    next(error);
  }
}

export async function join(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: responsibleId } = getAuthenticatedUser(req);
    const { inviteCode } = req.body;

    await joinFamilyByInviteCode(inviteCode, responsibleId);

    return res
      .status(HTTP_STATUS.OK)
      .json(successResponse(SUCCESS_CODES.UPDATED, 'Você entrou na família com sucesso.'));
  } catch (error) {
    next(error);
  }
}

export async function removeResponsible(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: requesterId } = getAuthenticatedUser(req);
    const familyId = String(req.params.familyId);
    const responsibleIdToRemove = String(req.params.responsibleIdToRemove);

    await removeResponsibleFromFamily(familyId, responsibleIdToRemove, requesterId);

    return res
      .status(HTTP_STATUS.OK)
      .json(successResponse(SUCCESS_CODES.DELETED, 'Responsável removido da família.'));
  } catch (error) {
    next(error);
  }
}

export async function addChild(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: requesterId } = getAuthenticatedUser(req);
    const { familyId } = req.params;
    const { childId } = req.body;

    await addChildToFamily(familyId, childId, requesterId);

    return res
      .status(HTTP_STATUS.CREATED)
      .json(successResponse(SUCCESS_CODES.UPDATED, 'Criança adicionada à família.'));
  } catch (error) {
    next(error);
  }
}

export async function removeChild(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: requesterId } = getAuthenticatedUser(req);
    const { familyId, childId } = req.params;

    await removeChildFromFamily(familyId, childId, requesterId);

    return res
      .status(HTTP_STATUS.OK)
      .json(successResponse(SUCCESS_CODES.DELETED, 'Criança removida da família.'));
  } catch (error) {
    next(error);
  }
}