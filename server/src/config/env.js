import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGO_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/careerpilot'),
  REDIS_URL: z.string().min(1).default('redis://127.0.0.1:6379'),
  ACCESS_TOKEN_SECRET: z.string().min(32).default('development-access-secret-change-me-123'),
  REFRESH_TOKEN_SECRET: z.string().min(32).default('development-refresh-secret-change-me-123'),
  COOKIE_DOMAIN: z.string().optional(),
  COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
  MAX_RESUME_UPLOAD_BYTES: z.coerce.number().int().positive().default(10485760),
  STORAGE_PROVIDER: z.enum(['local', 's3']).default('local'),
  EMAIL_PROVIDER: z.enum(['log', 'smtp']).default('log')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;
