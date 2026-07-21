import { Router } from 'express';
import responsibleAuthRoute from './responsibleAuth.route.js';
import childAuthRoute from './childAuth.route.js';

const router = Router();

router.use('/auth/responsible', responsibleAuthRoute);
router.use('/auth/child', childAuthRoute);

export default router;