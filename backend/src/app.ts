import { logger } from '@config/logger.js';
import router from '@routes/index.route.js';
import cors from 'cors';
import express from 'express';
import { pinoHttp } from 'pino-http';

import { errorHandler } from '@/middlewares/error-handler.middleware.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger, autoLogging: true }));
app.use('/', router);
app.use(errorHandler);

export default app;
