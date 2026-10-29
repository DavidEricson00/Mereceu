import type { NextFunction, Request, Response } from 'express';

import { HTTP_STATUS } from '@/constants/http-status.js';
import { SUCCESS_CODES } from '@/constants/success-codes.js';
import {
  createReward,
  deleteReward,
  getReward,
  updateReward,
} from '@/services/reward.service.js';
import { successResponse } from '@/utils/api-response.js';
import {
  rewardFamilyParamsSchema,
  rewardParamsSchema,
} from '@/validations/reward/reward-params.schema.js';

// O middleware validate já checou req.params, mas o tipo do Express continua
// "string | string[]". Passar pelo schema de novo devolve os ids tipados,
// sem precisar de `as string`.

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId } = rewardFamilyParamsSchema.parse(req.params);

    const reward = await createReward(
      familyId,
      req.user.id,
      req.body,
      req.file,
    );

    return res
      .status(HTTP_STATUS.CREATED)
      .json(
        successResponse(
          SUCCESS_CODES.CREATED,
          'Recompensa criada com sucesso.',
          reward,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function getById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { familyId, rewardId } = rewardParamsSchema.parse(req.params);

    const reward = await getReward(familyId, rewardId, {
      id: req.user.id,
      role: req.user.role,
    });

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Recompensa encontrada com sucesso.',
          reward,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, rewardId } = rewardParamsSchema.parse(req.params);

    const reward = await updateReward(
      familyId,
      rewardId,
      req.user.id,
      req.body,
      req.file,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Recompensa atualizada com sucesso.',
          reward,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, rewardId } = rewardParamsSchema.parse(req.params);

    await deleteReward(familyId, rewardId, req.user.id);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.DELETED,
          'Recompensa excluída com sucesso.',
        ),
      );
  } catch (error) {
    next(error);
  }
}
