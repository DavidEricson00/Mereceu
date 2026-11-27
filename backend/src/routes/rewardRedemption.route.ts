import {
  approve,
  list,
  reject,
  request,
} from '@controllers/rewardRedemption.controller.js';
import { protect } from '@middlewares/protect.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import {
  redemptionFamilyParamsSchema,
  redemptionParamsSchema,
  requestRedemptionParamsSchema,
} from '@validations/reward-redemption/params.schema.js';
import { Router } from 'express';

// Montado em index.route.ts em '/family/:familyId': os paths abaixo já incluem
// 'rewards/...' e 'reward-redemptions/...'.
const router = Router({ mergeParams: true });

router.post(
  '/rewards/:rewardId/redemptions',
  ...protect('CHILD'),
  validate(requestRedemptionParamsSchema, 'params'),
  request,
);

// Sem validate na query: o controller valida os filtros (req.query é somente
// leitura no Express 5, e o validate não consegue reatribuí-lo).
router.get(
  '/reward-redemptions',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(redemptionFamilyParamsSchema, 'params'),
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
