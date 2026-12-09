import { readFileSync } from 'node:fs';
import path from 'node:path';

import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';

const router = Router();

const openapiPath = path.resolve(process.cwd(), 'docs/openapi.yaml');

const openapiDocument = YAML.parse(readFileSync(openapiPath, 'utf-8'));

router.use('/', swaggerUi.serve);
router.get('/', swaggerUi.setup(openapiDocument));

export default router;
