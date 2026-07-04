import 'dotenv/config';

import cors from 'cors';
import express from 'express';

import { env } from './config/env.js';
import router from './routes/index.route.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/', router);

const PORT = env.PORT;

app.listen(PORT, () => {
  console.log('Servidor rodando na porta ', PORT);
});
