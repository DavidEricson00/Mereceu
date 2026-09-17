import { Router } from 'express';

import { deleteMe, updateMe } from '@/controllers/child.controller.js';
import { protect } from '@/middlewares/protect.middleware.js';
import { validate } from '@/middlewares/validate.middleware.js';
import { updateChildSchema } from '@/validations/child/update.schema.js';


const router = Router();

router.patch(
  '/me',
  ...protect('CHILD'),
  validate(updateChildSchema),
  updateMe,
);

router.delete(
  '/me',
  ...protect('CHILD'),
  deleteMe,
);

export default router;
