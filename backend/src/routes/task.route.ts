import {
  create,
  findAll,
  findById,
  remove,
  reopen,
  update,
} from '@controllers/task.controller.js';
import { create as createCompletion } from '@controllers/taskCompletion.controller.js';
import { protect } from '@middlewares/protect.middleware.js';
import { upload } from '@middlewares/upload.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import { createTaskSchema } from '@validations/task/create.schema.js';
import { listTasksQuerySchema } from '@validations/task/list-query.schema.js';
import {
  taskFamilyParamsSchema,
  taskParamsSchema,
} from '@validations/task/task-params.schema.js';
import { updateTaskSchema } from '@validations/task/update.schema.js';
import { Router } from 'express';

const router = Router({ mergeParams: true });

router.get(
  '/',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(taskFamilyParamsSchema, 'params'),
  validate(listTasksQuerySchema, 'query'),
  findAll,
);

router.post(
  '/',
  ...protect('RESPONSIBLE'),
  validate(taskFamilyParamsSchema, 'params'),
  upload.single('image'),
  validate(createTaskSchema, 'body'),
  create,
);

router.post(
  '/:taskId/completions',
  ...protect('CHILD'),
  validate(taskParamsSchema, 'params'),
  upload.single('proof'),
  createCompletion,
);

router.get(
  '/:taskId',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(taskParamsSchema, 'params'),
  findById,
);

router.patch(
  '/:taskId',
  ...protect('RESPONSIBLE'),
  validate(taskParamsSchema, 'params'),
  upload.single('image'),
  validate(updateTaskSchema, 'body'),
  update,
);

router.post(
  '/:taskId/reopen',
  ...protect('RESPONSIBLE'),
  validate(taskParamsSchema, 'params'),
  reopen,
);

router.delete(
  '/:taskId',
  ...protect('RESPONSIBLE'),
  validate(taskParamsSchema, 'params'),
  remove,
);

export default router;
