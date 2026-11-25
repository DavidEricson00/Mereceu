import { HTTP_STATUS } from '@constants/http-status.js';
import { SUCCESS_CODES } from '@constants/success-codes.js';
import {
  createTask,
  deleteTask,
  getTaskById,
  updateTask,
} from '@services/task.service.js';
import { successResponse } from '@utils/api-response.js';
import { taskIdParamsSchema } from '@validations/task/task-params.schema.js';
import type { NextFunction, Request, Response } from 'express';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await createTask(req.user.id, req.body, req.file);

    return res
      .status(HTTP_STATUS.CREATED)
      .json(
        successResponse(
          SUCCESS_CODES.CREATED,
          'Tarefa criada com sucesso.',
          task,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function findById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const { taskId } = taskIdParamsSchema.parse(req.params);

    const task = await getTaskById(actor, taskId);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Tarefa encontrada com sucesso.',
          task,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const { taskId } = taskIdParamsSchema.parse(req.params);

    const task = await updateTask(req.user.id, taskId, req.body, req.file);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Tarefa atualizada com sucesso.',
          task,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const { taskId } = taskIdParamsSchema.parse(req.params);

    await deleteTask(req.user.id, taskId);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(SUCCESS_CODES.DELETED, 'Tarefa excluída com sucesso.'),
      );
  } catch (error) {
    next(error);
  }
}
