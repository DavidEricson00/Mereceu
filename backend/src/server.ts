import 'dotenv/config';
import { env } from '@config/env.js';
import { logger } from '@config/logger.js';
import { errorHandler } from '@middlewares/error-handler.js';
import router from '@routes/index.route.js';
import cors from 'cors';
import express from 'express';
import { pinoHttp } from 'pino-http';

const app = express();

app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger, autoLogging: true }));
app.use('/', router);
app.use(errorHandler);

const PORT = env.PORT;

app.listen(PORT, () => {
  console.log('Servidor rodando na porta ', PORT);
});
