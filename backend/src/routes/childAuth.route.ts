import { login, register } from '@controllers/childAuth.controller.js';
import { protect } from '@middlewares/protect.middleware.js';
import { upload } from '@middlewares/upload.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import { loginChildSchema } from '@validations/child/login.schema.js';
import { registerChildSchema } from '@validations/child/register.schema.js';
import { Router } from 'express';

const router = Router();

router.post(
  '/register',
  ...protect('RESPONSIBLE'),
  upload.single('photo'),
  validate(registerChildSchema, 'body'),
  register,
);

router.post('/login', validate(loginChildSchema, 'body'), login);

export default router;
