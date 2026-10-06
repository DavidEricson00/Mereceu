import { Router } from 'express';

import {
  deleteMe,
  regenerateMyLoginCode,
  updateMe,
} from '@/controllers/child.controller.js';
import { protect } from '@/middlewares/protect.middleware.js';
import { upload } from '@/middlewares/upload.middleware.js';
import { validate } from '@/middlewares/validate.middleware.js';
import { updateChildSchema } from '@/validations/child/update.schema.js';

const router = Router();

router.patch(
  '/me',
  ...protect('CHILD'),
  upload.single('photo'),
  validate(updateChildSchema, 'body'),
  updateMe,
);

router.delete('/me', ...protect('CHILD'), deleteMe);

router.post(
  '/me/login-code/regenerate',
  ...protect('CHILD'),
  regenerateMyLoginCode,
);

export default router;
