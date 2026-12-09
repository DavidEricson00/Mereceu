import { HTTP_STATUS } from '@constants/http-status.js';
import { SUCCESS_CODES } from '@constants/success-codes.js';
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  reopenTask,
  updateTask,
} from '@services/task.service.js';
import { successResponse } from '@utils/api-response.js';
import { listTasksQuerySchema } from '@validations/task/list-query.schema.js';
import {
  taskFamilyParamsSchema,
  taskParamsSchema,
} from '@validations/task/task-params.schema.js';
import type { NextFunction, Request, Response } from 'express';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId } = taskFamilyParamsSchema.parse(req.params);

    const task = await createTask(familyId, req.user.id, req.body, req.file);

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

export async function findAll(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId } = taskFamilyParamsSchema.parse(req.params);
    const filters = listTasksQuerySchema.parse(req.query);

    const tasks = await listTasks(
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
          'Tarefas listadas com sucesso.',
          tasks,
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
    const { familyId, taskId } = taskParamsSchema.parse(req.params);

    const task = await getTask(familyId, taskId, {
      id: req.user.id,
      role: req.user.role,
    });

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
    const { familyId, taskId } = taskParamsSchema.parse(req.params);

    const task = await updateTask(
      familyId,
      taskId,
      req.user.id,
      req.body,
      req.file,
    );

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

export async function reopen(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, taskId } = taskParamsSchema.parse(req.params);

    const task = await reopenTask(familyId, taskId, req.user.id);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Tarefa reaberta com sucesso.',
          task,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const { familyId, taskId } = taskParamsSchema.parse(req.params);

    await deleteTask(familyId, taskId, req.user.id);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(SUCCESS_CODES.DELETED, 'Tarefa excluída com sucesso.'),
      );
  } catch (error) {
    next(error);
  }
}
