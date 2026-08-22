import { login, register } from '@controllers/childAuth.controller.js';
import { validate } from '@middlewares/validate.middleware.js';
import { loginChildSchema } from '@validations/child/login.schema.js';
import { registerChildSchema } from '@validations/child/register.schema.js';
import { Router } from 'express';

import { authenticate } from '@/middlewares/auth.middleware.js';
import { authorize } from '@/middlewares/authorize.middleware.js';

const router = Router();

router.post('/register', validate(registerChildSchema), authenticate, authorize('RESPONSIBLE'), register);

router.post('/login', validate(loginChildSchema), login);

export default router;
