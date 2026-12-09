import {
  addChild,
  create,
  findAll,
  findById,
  getChildPoints,
  join,
  leave,
  regenerateInviteCode,
  remove,
  removeChild,
  removeResponsible,
  update,
  updateResponsibleRole,
} from '@controllers/family.controller.js';
import { protect } from '@middlewares/protect.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import rewardRoute from '@routes/reward.route.js';
import rewardRedemptionRoute from '@routes/rewardRedemption.route.js';
import taskRoute from '@routes/task.route.js';
import taskCompletionRoute from '@routes/taskCompletion.route.js';
import { addChildFamilySchema } from '@validations/family/add-child.schema.js';
import { createFamilySchema } from '@validations/family/create.schema.js';
import { familyChildParamsSchema } from '@validations/family/family-child-params.schema.js';
import { familyIdParamsSchema } from '@validations/family/family-params.schema.js';
import { familyResponsibleParamsSchema } from '@validations/family/family-responsible-params.schema.js';
import { joinFamilySchema } from '@validations/family/join.schema.js';
import { updateRoleSchema } from '@validations/family/update-role.schema.js';
import { updateFamilySchema } from '@validations/family/update.schema.js';
import { Router } from 'express';

const router = Router();

router.post(
  '/join',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(joinFamilySchema, 'body'),
  join,
);

router.post(
  '/',
  ...protect('RESPONSIBLE'),
  validate(createFamilySchema, 'body'),
  create,
);

router.get('/', ...protect('RESPONSIBLE', 'CHILD'), findAll);

router.get(
  '/:familyId',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(familyIdParamsSchema, 'params'),
  findById,
);

router.patch(
  '/:familyId',
  ...protect('RESPONSIBLE'),
  validate(familyIdParamsSchema, 'params'),
  validate(updateFamilySchema, 'body'),
  update,
);

router.delete(
  '/:familyId',
  ...protect('RESPONSIBLE'),
  validate(familyIdParamsSchema, 'params'),
  remove,
);

router.post(
  '/:familyId/invite-code/regenerate',
  ...protect('RESPONSIBLE'),
  validate(familyIdParamsSchema, 'params'),
  regenerateInviteCode,
);

router.delete(
  '/:familyId/membership',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(familyIdParamsSchema, 'params'),
  leave,
);

router.patch(
  '/:familyId/responsibles/:responsibleId/role',
  ...protect('RESPONSIBLE'),
  validate(familyResponsibleParamsSchema, 'params'),
  validate(updateRoleSchema, 'body'),
  updateResponsibleRole,
);

router.delete(
  '/:familyId/responsibles/:responsibleId',
  ...protect('RESPONSIBLE'),
  validate(familyResponsibleParamsSchema, 'params'),
  removeResponsible,
);

router.post(
  '/:familyId/children',
  ...protect('RESPONSIBLE'),
  validate(familyIdParamsSchema, 'params'),
  validate(addChildFamilySchema, 'body'),
  addChild,
);

router.get(
  '/:familyId/children/:childId/points',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(familyChildParamsSchema, 'params'),
  getChildPoints,
);

router.delete(
  '/:familyId/children/:childId',
  ...protect('RESPONSIBLE'),
  validate(familyChildParamsSchema, 'params'),
  removeChild,
);

router.use('/:familyId/rewards', rewardRoute);
router.use('/:familyId/tasks', taskRoute);
router.use('/:familyId', rewardRedemptionRoute);
router.use('/:familyId/completions', taskCompletionRoute);

export default router;
