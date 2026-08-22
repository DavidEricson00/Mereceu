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
  CORS_ORIGIN: z.string().min(1),
  });

export const env = envSchema.parse(process.env);
