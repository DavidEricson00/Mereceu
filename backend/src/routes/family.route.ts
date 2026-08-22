import { Router } from 'express';
import {
  create,
  join,
  removeResponsible,
  addChild,
  removeChild,
} from '../controllers/family.controller.js';
import { authenticate } from '@middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.post('/', create);
router.post('/join', join);
router.delete('/:familyId/responsibles/:responsibleIdToRemove', removeResponsible);
router.post('/:familyId/children', addChild);
router.delete('/:familyId/children/:childId', removeChild);

export default router;