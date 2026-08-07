import { Router } from 'express';

import childAuthRoute from './childAuth.route.js';
import responsibleAuthRoute from './responsibleAuth.route.js';
import healthRouter from './health.route.js';

const router = Router();

router.use('/auth/child', childAuthRoute);
router.use('/auth/responsible', responsibleAuthRoute);
router.use('/health', healthRouter);

export default router;
