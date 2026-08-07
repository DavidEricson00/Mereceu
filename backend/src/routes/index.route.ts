import { Router } from 'express';

import childAuthRoute from './childAuth.route.js';
import responsibleAuthRoute from './responsibleAuth.route.js';

const router = Router();

router.use('/auth/responsible', responsibleAuthRoute);
router.use('/auth/child', childAuthRoute);

export default router;
