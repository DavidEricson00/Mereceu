import authRoute from '@routes/auth.route.js';
import childAuthRoute from '@routes/childAuth.route.js';
import familyRoute from '@routes/family.route.js';
import healthRouter from '@routes/health.route.js';
import responsibleAuthRoute from '@routes/responsibleAuth.route.js';
import { Router } from 'express';

const router = Router();

router.use('/auth', authRoute);
router.use('/auth/child', childAuthRoute);
router.use('/auth/responsible', responsibleAuthRoute);
router.use('/family', familyRoute);
router.use('/health', healthRouter);

export default router;
