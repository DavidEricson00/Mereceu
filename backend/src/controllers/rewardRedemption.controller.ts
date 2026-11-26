import type { NextFunction, Request, Response } from 'express';

import { HTTP_STATUS } from '@/constants/http-status.js';
import { SUCCESS_CODES } from '@/constants/success-codes.js';
import {
  approveRedemption,
  listRedemptions,
  rejectRedemption,
  requestRedemption,
} from '@/services/rewardRedemption.service.js';
import { successResponse } from '@/utils/api-response.js';
import { listRedemptionsQuerySchema } from '@/validations/reward-redemption/list-query.schema.js';
import {
  redemptionFamilyParamsSchema,
  redemptionParamsSchema,
  requestRedemptionParamsSchema,
} from '@/validations/reward-redemption/params.schema.js';

// Como no reward.controller: o validate já checou req.params, mas o tipo do
// Express continua "string | string[]". Passar pelo schema devolve ids tipados.

export async function request(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, rewardId } = requestRedemptionParamsSchema.parse(
      req.params,
    );

    const redemption = await requestRedemption(
      familyId,
      rewardId,
      req.user.id,
    );

    return res
      .status(HTTP_STATUS.CREATED)
      .json(
        successResponse(
          SUCCESS_CODES.CREATED,
          'Resgate solicitado com sucesso.',
          redemption,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId } = redemptionFamilyParamsSchema.parse(req.params);
    const query = listRedemptionsQuerySchema.parse(req.query);

    const redemptions = await listRedemptions(
      familyId,
      { id: req.user.id, role: req.user.role },
      query,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Resgates listados com sucesso.',
          redemptions,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function approve(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, redemptionId } = redemptionParamsSchema.parse(req.params);

    const redemption = await approveRedemption(
      familyId,
      redemptionId,
      req.user.id,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Resgate aprovado com sucesso.',
          redemption,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function reject(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, redemptionId } = redemptionParamsSchema.parse(req.params);

    const redemption = await rejectRedemption(
      familyId,
      redemptionId,
      req.user.id,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Resgate recusado com sucesso.',
          redemption,
        ),
      );
  } catch (error) {
    next(error);
  }
}
