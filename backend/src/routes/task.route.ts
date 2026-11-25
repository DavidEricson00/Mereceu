import {
  create,
  findById,
  remove,
  update,
} from '@controllers/task.controller.js';
import { protect } from '@middlewares/protect.middleware.js';
import { upload } from '@middlewares/upload.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import { createTaskSchema } from '@validations/task/create.schema.js';
import {
  taskFamilyParamsSchema,
  taskParamsSchema,
} from '@validations/task/task-params.schema.js';
import { updateTaskSchema } from '@validations/task/update.schema.js';
import { Router } from 'express';

const router = Router({ mergeParams: true });

router.post(
  '/',
  ...protect('RESPONSIBLE'),
  validate(taskFamilyParamsSchema, 'params'),
  upload.single('image'),
  validate(createTaskSchema, 'body'),
  create,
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

router.delete(
  '/:taskId',
  ...protect('RESPONSIBLE'),
  validate(taskParamsSchema, 'params'),
  remove,
);

export default router;
