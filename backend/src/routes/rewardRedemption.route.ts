import {
  approve,
  list,
  reject,
  request,
} from '@controllers/rewardRedemption.controller.js';
import { protect } from '@middlewares/protect.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import { listRedemptionsQuerySchema } from '@validations/reward-redemption/list-query.schema.js';
import { Router } from 'express';

import {
  redemptionFamilyParamsSchema,
  redemptionParamsSchema,
  requestRedemptionParamsSchema,
} from '@/validations/reward-redemption/params.schema.js';

// Montar em index.route.ts em '/family/:familyId': os paths abaixo já incluem
// 'rewards/...' e 'reward-redemptions/...'.
const router = Router({ mergeParams: true });

router.post(
  '/rewards/:rewardId/redemptions',
  ...protect('CHILD'),
  validate(requestRedemptionParamsSchema, 'params'),
  request,
);

router.get(
  '/reward-redemptions',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(redemptionFamilyParamsSchema, 'params'),
  validate(listRedemptionsQuerySchema, 'query'),
  list,
);

router.post(
  '/reward-redemptions/:redemptionId/approve',
  ...protect('RESPONSIBLE'),
  validate(redemptionParamsSchema, 'params'),
  approve,
);

router.post(
  '/reward-redemptions/:redemptionId/reject',
  ...protect('RESPONSIBLE'),
  validate(redemptionParamsSchema, 'params'),
  reject,
);

export default router;
