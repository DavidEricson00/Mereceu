import { HTTP_STATUS } from '@constants/http-status.js';
import { SUCCESS_CODES } from '@constants/success-codes.js';
import {
  approveTaskCompletion,
  cancelTaskCompletion,
  createTaskCompletion,
  listTaskCompletions,
  rejectTaskCompletion,
} from '@services/taskCompletion.service.js';
import { successResponse } from '@utils/api-response.js';
import { taskParamsSchema } from '@validations/task/task-params.schema.js';
import { listTaskCompletionsQuerySchema } from '@validations/task-completion/list-query.schema.js';
import {
  taskCompletionFamilyParamsSchema,
  taskCompletionParamsSchema,
} from '@validations/task-completion/params.schema.js';
import { rejectTaskCompletionSchema } from '@validations/task-completion/reject.schema.js';
import type { NextFunction, Request, Response } from 'express';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, taskId } = taskParamsSchema.parse(req.params);

    const completion = await createTaskCompletion(
      familyId,
      taskId,
      req.user.id,
      req.file,
    );

    return res
      .status(HTTP_STATUS.CREATED)
      .json(
        successResponse(
          SUCCESS_CODES.CREATED,
          'Atividade enviada para análise com sucesso.',
          completion,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function findAll(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId } = taskCompletionFamilyParamsSchema.parse(req.params);
    const filters = listTaskCompletionsQuerySchema.parse(req.query);

    const completions = await listTaskCompletions(
      familyId,
      {
        id: req.user.id,
        role: req.user.role,
      },
      filters,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Envios de atividades listados com sucesso.',
          completions,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, completionId } = taskCompletionParamsSchema.parse(
      req.params,
    );

    await cancelTaskCompletion(familyId, completionId, req.user.id);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.DELETED,
          'Envio de atividade cancelado com sucesso.',
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function approve(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, completionId } = taskCompletionParamsSchema.parse(
      req.params,
    );

    const completion = await approveTaskCompletion(
      familyId,
      completionId,
      req.user.id,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.APPROVED,
          'Atividade aprovada com sucesso.',
          completion,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function reject(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, completionId } = taskCompletionParamsSchema.parse(
      req.params,
    );
    const body = rejectTaskCompletionSchema.parse(req.body);

    const completion = await rejectTaskCompletion(
      familyId,
      completionId,
      req.user.id,
      body,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.REJECTED,
          'Atividade recusada com sucesso.',
          completion,
        ),
      );
  } catch (error) {
    next(error);
  }
}
