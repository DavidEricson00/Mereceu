import { Router } from 'express';

import childAuthRoute from './childAuth.route.js';
import responsibleAuthRoute from './responsibleAuth.route.js';

const router = Router();

router.use('/auth/child', childAuthRoute);
router.use('/auth/responsible', responsibleAuthRoute);

export default router;
