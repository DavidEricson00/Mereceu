import {
  approve,
  findAll,
  reject,
  remove,
} from '@controllers/taskCompletion.controller.js';
import { protect } from '@middlewares/protect.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import { listTaskCompletionsQuerySchema } from '@validations/task-completion/list-query.schema.js';
import {
  taskCompletionFamilyParamsSchema,
  taskCompletionParamsSchema,
} from '@validations/task-completion/params.schema.js';
import { rejectTaskCompletionSchema } from '@validations/task-completion/reject.schema.js';
import { Router } from 'express';

const router = Router({ mergeParams: true });

router.get(
  '/',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(taskCompletionFamilyParamsSchema, 'params'),
  validate(listTaskCompletionsQuerySchema, 'query'),
  findAll,
);

router.delete(
  '/:completionId',
  ...protect('CHILD'),
  validate(taskCompletionParamsSchema, 'params'),
  remove,
);

router.patch(
  '/:completionId/approve',
  ...protect('RESPONSIBLE'),
  validate(taskCompletionParamsSchema, 'params'),
  approve,
);

router.patch(
  '/:completionId/reject',
  ...protect('RESPONSIBLE'),
  validate(taskCompletionParamsSchema, 'params'),
  validate(rejectTaskCompletionSchema, 'body'),
  reject,
);

export default router;
