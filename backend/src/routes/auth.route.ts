import { me } from '@controllers/auth.controller.js';
import { authenticate } from '@middlewares/auth.middleware.js';
import { Router } from 'express';

const router = Router();

router.get('/me', authenticate, me);

export default router;
