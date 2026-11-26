import authRoute from '@routes/auth.route.js';
import childRoute from '@routes/child.route.js';
import childAuthRoute from '@routes/childAuth.route.js';
import docsRoute from '@routes/docs.route.js';
import familyRoute from '@routes/family.route.js';
import healthRouter from '@routes/health.route.js';
import responsibleRoute from '@routes/responsible.route.js';
import responsibleAuthRoute from '@routes/responsibleAuth.route.js';
import rewardRedemptionRouter from '@routes/rewardRedemption.route.js';
import { Router } from 'express';

const router = Router();

router.use('/auth', authRoute);

router.use('/auth/child', childAuthRoute);
router.use('/auth/responsible', responsibleAuthRoute);
router.use('/family/:familyId', rewardRedemptionRouter);
router.use('/child', childRoute);
router.use('/responsible', responsibleRoute);
router.use('/family', familyRoute);

router.use('/health', healthRouter);

router.use('/docs', docsRoute);

export default router;
