import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),

  DATABASE_URL: z.string().min(1),

  JWT_SECRET: z.string().min(32),

  CORS_ORIGIN: z
    .string()
    .min(1)
    .default('http://localhost:8081')
    .transform((value) => value.split(',').map((origin) => origin.trim())),

  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  // Vazio ou ausente = AWS S3 real. Em dev local: http://localhost:4566
  S3_ENDPOINT: z
    .string()
    .optional()
    .transform((value) => (value && value.trim() !== '' ? value : undefined))
    .pipe(z.url().optional()),
  S3_REGION: z.string().min(1).default('us-east-1'),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_FORCE_PATH_STYLE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export const env = envSchema.parse(process.env);
