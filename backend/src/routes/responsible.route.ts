import {
  deleteMe,
  updateMe,
  updateMyPassword,
} from '@controllers/responsible.controller.js';
import { protect } from '@middlewares/protect.middleware.js';
import { upload } from '@middlewares/upload.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import { updateResponsiblePasswordSchema } from '@validations/responsible/update-password.schema.js';
import { updateResponsibleSchema } from '@validations/responsible/update.schema.js';
import { Router } from 'express';

const router = Router();

router.patch(
  '/me',
  ...protect('RESPONSIBLE'),
  upload.single('photo'),
  validate(updateResponsibleSchema, 'body'),
  updateMe,
);

router.delete('/me', ...protect('RESPONSIBLE'), deleteMe);

router.patch(
  '/me/password',
  ...protect('RESPONSIBLE'),
  validate(updateResponsiblePasswordSchema, 'body'),
  updateMyPassword,
);

export default router;
