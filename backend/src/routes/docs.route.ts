import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';

const router = Router();

const openapiPath = fileURLToPath(
  new URL('../../docs/openapi.yaml', import.meta.url),
);

const openapiDocument = YAML.parse(readFileSync(openapiPath, 'utf-8'));

router.use('/', swaggerUi.serve);
router.get('/', swaggerUi.setup(openapiDocument));

export default router;
