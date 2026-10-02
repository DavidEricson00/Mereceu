import { beforeAll, afterAll } from '@jest/globals';

import prisma from '../src/config/prisma.js';

process.env.DATABASE_URL =
  'postgresql://postgres:postgres@localhost:5433/mereceu_test';
process.env.JWT_SECRET = 'segredo-teste-jwt-com-32-caracteres';

beforeAll(async () => {
  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
});
