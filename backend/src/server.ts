import 'dotenv/config';

import { env } from '@config/env.js';
import { logger } from '@config/logger.js';
import prisma from '@config/prisma.js';
import { ensureBucket } from '@config/storage.js';

import app from './app.js';

const PORT = env.PORT;

if (env.NODE_ENV !== 'production') {
  await ensureBucket();
}

const server = app.listen(PORT, () => {
  logger.info(`Servidor rodando na porta ${PORT}`);
});

async function shutdown(signal: string) {
  logger.info(`Recebido ${signal}. Iniciando desligamento...`);

  server.close(async () => {
    try {
      await prisma.$disconnect();

      logger.info('Servidor encerrado com sucesso.');

      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, 'Erro ao desconectar do banco de dados.');

      process.exit(1);
    }
  });
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
