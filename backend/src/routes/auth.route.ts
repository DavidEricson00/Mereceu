import { me } from '@controllers/auth.controller.js';
import { authenticate } from '@middlewares/auth.middleware.js';
import { login, register } from '@controllers/responsibleAuth.controller.js';
import { upload } from '@middlewares/upload.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import { loginResponsibleSchema } from '@validations/responsible/login.schema.js';
import { registerResponsibleSchema } from '@validations/responsible/register.schema.js';
import { Router } from 'express';

const router = Router();

router.get('/me', authenticate, me);
router.post(
  '/register',
  upload.single('photo'),
  validate(registerResponsibleSchema, 'body'),
  register,
);

router.post('/login', validate(loginResponsibleSchema, 'body'), login);

export default router;
