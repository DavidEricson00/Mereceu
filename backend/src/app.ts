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
    origin(origin, callback) {
      if (!origin || env.CORS_ORIGIN.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origem não permitida pelo CORS.'));
    },
  }),
);

app.use(express.json({ limit: '1mb' }));

app.use(
  pinoHttp({
    logger,
    autoLogging:
      env.NODE_ENV === 'test'
        ? false
        : {
            ignore: (req) => req.url === '/health',
          },
  }),
);
app.use('/', router);

app.use(notFound);
app.use(errorHandler);

export default app;
