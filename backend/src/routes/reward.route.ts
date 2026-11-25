import {
  create,
  getById,
  remove,
  update,
} from '@controllers/reward.controller.js';
import { protect } from '@middlewares/protect.middleware.js';
import { upload } from '@middlewares/upload.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import { createRewardSchema } from '@validations/reward/create.schema.js';
import {
  rewardFamilyParamsSchema,
  rewardParamsSchema,
} from '@validations/reward/reward-params.schema.js';
import { updateRewardSchema } from '@validations/reward/update.schema.js';
import { Router } from 'express';

const router = Router({ mergeParams: true });

router.post(
  '/',
  ...protect('RESPONSIBLE'),
  validate(rewardFamilyParamsSchema, 'params'),
  upload.single('image'),
  validate(createRewardSchema, 'body'),
  create,
);

router.get(
  '/:rewardId',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(rewardParamsSchema, 'params'),
  getById,
);

router.patch(
  '/:rewardId',
  ...protect('RESPONSIBLE'),
  validate(rewardParamsSchema, 'params'),
  upload.single('image'),
  validate(updateRewardSchema, 'body'),
  update,
);

router.delete(
  '/:rewardId',
  ...protect('RESPONSIBLE'),
  validate(rewardParamsSchema, 'params'),
  remove,
);

export default router;
