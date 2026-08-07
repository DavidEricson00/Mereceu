import { env } from '@config/env.js';
import { logger } from '@config/logger.js';
import { errorHandler } from '@middlewares/error-handler.middleware.js';
import { notFound } from '@middlewares/not-found.middleware.js';
import router from '@routes/index.route.js';
import cors from 'cors';
import express from 'express';
import { pinoHttp } from 'pino-http';

const app = express();

app.use(
  cors({
    origin: env.CORS_ORIGIN,
  }),
);

app.use(express.json({ limit: '1mb' }));
app.use(pinoHttp({ logger, autoLogging: true }));

app.use('/', router);

app.use(notFound);
app.use(errorHandler);

export default app;
