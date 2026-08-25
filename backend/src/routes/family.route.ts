import { authenticate } from '@middlewares/auth.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import { Router } from 'express';

import {
  create,
  join,
  removeResponsible,
  addChild,
  removeChild,
} from '../controllers/family.controller.js';
import {
  createFamilySchema,
  joinFamilySchema,
  addChildToFamilySchema,
} from '../validations/schemas/family.schema.js';

const router = Router();

router.use(authenticate);

router.post('/', validate(createFamilySchema), create);
router.post('/join', validate(joinFamilySchema), join);
router.delete(
  '/:familyId/responsibles/:responsibleIdToRemove',
  removeResponsible,
);
router.post('/:familyId/children', validate(addChildToFamilySchema), addChild);
router.delete('/:familyId/children/:childId', removeChild);

export default router;
