import { z } from 'zod';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const developmentSecrets = {
  ACCESS_TOKEN_SECRET: 'development-access-secret-change-me-123',
  REFRESH_TOKEN_SECRET: 'development-refresh-secret-change-me-123',
  CSRF_SECRET: 'development-csrf-secret-change-me-123456'
};

function isPlaceholderSecret(value) {
  return value === developmentSecrets.ACCESS_TOKEN_SECRET
    || value === developmentSecrets.REFRESH_TOKEN_SECRET
    || value === developmentSecrets.CSRF_SECRET
    || value.startsWith('dev-only-')
    || /\b(change[-_ ]?me|placeholder|example|sample|your[-_ ]|replace[-_ ]?me|development)\b/i.test(value);
}

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url().refine((value) => new URL(value).origin === value, {
    message: 'CLIENT_URL must be an origin URL without a path'
  }).default('http://localhost:5173'),
  MONGO_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/careerpilot'),
  REDIS_URL: z.string().min(1).default('redis://127.0.0.1:6379'),
  ACCESS_TOKEN_SECRET: z.string().min(32).optional(),
  REFRESH_TOKEN_SECRET: z.string().min(32).optional(),
  CSRF_SECRET: z.string().min(32).optional(),
  ACCESS_TOKEN_TTL: z.string().regex(/^\d+[smhd]$/).default('10m'),
  REFRESH_SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  MAX_REFRESH_ROTATIONS: z.coerce.number().int().positive().max(10000).default(1000),
  JWT_ISSUER: z.string().min(1).default('careerpilot-api'),
  JWT_AUDIENCE: z.string().min(1).default('careerpilot-client'),
  COOKIE_DOMAIN: z.string().optional(),
  COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
  COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('lax'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  AUTH_REGISTER_LIMIT: z.coerce.number().int().positive().default(5),
  AUTH_LOGIN_LIMIT: z.coerce.number().int().positive().default(10),
  AUTH_REFRESH_LIMIT: z.coerce.number().int().positive().default(30),
  MAX_RESUME_UPLOAD_BYTES: z.coerce.number().int().positive().default(10485760),
  STORAGE_PROVIDER: z.enum(['local', 's3']).default('local'),
  LOCAL_STORAGE_ROOT: z.string().min(1).default('./private/resumes'),
  RESUME_QUEUE_NAME: z.string().min(1).default('careerpilot-resume'),
  RESUME_QUEUE_CONCURRENCY: z.coerce.number().int().positive().max(20).default(2),
  RESUME_RETRY_ATTEMPTS: z.coerce.number().int().positive().max(10).default(3),
  RESUME_RETRY_DELAY_MS: z.coerce.number().int().positive().default(5000),
  AI_PROVIDER: z.preprocess(
    (value) => value === 'openai' ? 'openai-compatible' : value,
    z.enum(['disabled', 'openai-compatible'])
  ).default('disabled'),
  AI_API_KEY: z.string().optional(),
  AI_BASE_URL: z.string().url().optional(),
  AI_MODEL: z.string().min(1).default('gpt-4o-mini'),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  EMAIL_PROVIDER: z.enum(['log', 'smtp']).default('log')
}).superRefine((config, context) => {
  if (config.COOKIE_SAME_SITE === 'none' && config.COOKIE_SECURE !== 'true') {
    context.addIssue({
      code: 'custom',
      path: ['COOKIE_SECURE'],
      message: 'COOKIE_SECURE must be true when COOKIE_SAME_SITE is none'
    });
  }

  if (config.NODE_ENV !== 'development') {
    const secretKeys = Object.keys(developmentSecrets);
    for (const key of secretKeys) {
      const value = config[key];
      if (!value || isPlaceholderSecret(value)) {
        context.addIssue({
          code: 'custom',
          path: [key],
          message: `${key} must be explicitly configured with a non-placeholder value outside development`
        });
      }
    }
    for (let index = 0; index < secretKeys.length; index += 1) {
      const key = secretKeys[index];
      if (config[key] && secretKeys.slice(0, index).some((otherKey) => config[otherKey] === config[key])) {
        context.addIssue({
          code: 'custom',
          path: [key],
          message: `${key} must not reuse another authentication secret`
        });
      }
    }
  }

  if (config.NODE_ENV === 'production') {
    if (config.COOKIE_SECURE !== 'true') {
      context.addIssue({
        code: 'custom',
        path: ['COOKIE_SECURE'],
        message: 'COOKIE_SECURE must be true in production'
      });
    }

    if (!config.CLIENT_URL.startsWith('https://')) {
      context.addIssue({
        code: 'custom',
        path: ['CLIENT_URL'],
        message: 'CLIENT_URL must use HTTPS in production'
      });
    }
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

export const env = {
  ...parsed.data,
  LOCAL_STORAGE_ROOT: path.isAbsolute(parsed.data.LOCAL_STORAGE_ROOT)
    ? parsed.data.LOCAL_STORAGE_ROOT
    : path.resolve(fileURLToPath(new URL('../../../', import.meta.url)), parsed.data.LOCAL_STORAGE_ROOT),
  ACCESS_TOKEN_SECRET: parsed.data.ACCESS_TOKEN_SECRET || developmentSecrets.ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET: parsed.data.REFRESH_TOKEN_SECRET || developmentSecrets.REFRESH_TOKEN_SECRET,
  CSRF_SECRET: parsed.data.CSRF_SECRET || developmentSecrets.CSRF_SECRET
};
