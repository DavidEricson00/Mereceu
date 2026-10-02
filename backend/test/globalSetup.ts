import { execSync } from 'node:child_process';

export default async () => {
  process.env.DATABASE_URL =
    'postgresql://postgres:postgres@localhost:5433/mereceu_test';

  execSync('npx prisma migrate reset --force', {
    stdio: 'inherit',
    env: process.env,
  });
};
