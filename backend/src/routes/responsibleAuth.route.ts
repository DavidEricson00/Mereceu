import {
  login,
  register,
} from '@controllers/responsibleAuth.controller.js';
import { validate } from '@middlewares/validate.middleware.js';
import {
  loginResponsibleSchema,
} from '@validations/responsible/login.schema.js';
import {
  registerResponsibleSchema,
} from '@validations/responsible/register.schema.js';
import { Router } from 'express';

const router = Router();

router.post(
  '/register',
  validate(registerResponsibleSchema),
  register,
);

router.post(
  '/login',
  validate(loginResponsibleSchema),
  login,
);

export default router;
