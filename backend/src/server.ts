import 'dotenv/config';

import { env } from '@config/env.js';
import { logger } from '@config/logger.js';

import app from './app.js';

const PORT = env.PORT;

app.listen(PORT, () => {
  logger.info(`Servidor rodando na porta ${PORT}`);
});
