import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => {
    if (typeof value === 'string' && value.trim() === '') return undefined;
    return value;
  }, schema);

const envSchema = z.object({
  NODE_ENV: emptyToUndefined(z.enum(['development', 'test', 'production']).default('development')),
  PORT: emptyToUndefined(z.coerce.number().int().positive().default(5000)),
  CLIENT_URL: emptyToUndefined(z.string().url().optional()),

  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_ACCESS_SECRET: z.string().min(1, 'JWT_ACCESS_SECRET is required'),
  JWT_REFRESH_SECRET: z.string().min(1, 'JWT_REFRESH_SECRET is required'),

  JWT_ACCESS_TTL: emptyToUndefined(z.string().default('15m')),
  JWT_REFRESH_TTL_DAYS: emptyToUndefined(z.coerce.number().int().positive().default(30)),
  BCRYPT_ROUNDS: emptyToUndefined(z.coerce.number().int().min(4).max(15).default(12)),
  COOKIE_SECURE: emptyToUndefined(z.coerce.boolean().optional()),

  BED_HOLD_MINUTES: emptyToUndefined(z.coerce.number().int().positive().default(15)),
  PAYMENT_REVIEW_WINDOW_HOURS: emptyToUndefined(z.coerce.number().int().positive().default(24)),
  OWNER_REMINDER_HOURS: emptyToUndefined(z.coerce.number().int().positive().default(2)),
  ADMIN_ALERT_HOURS: emptyToUndefined(z.coerce.number().int().positive().default(24)),
  PAYEE_MODE: emptyToUndefined(z.enum(['owner', 'platform']).default('owner')),
  PLATFORM_UPI_VPA: emptyToUndefined(z.string().optional()),
  PLATFORM_PAYEE_NAME: emptyToUndefined(z.string().optional()),
  REQUIRE_STUDENT_VERIFICATION: emptyToUndefined(z.coerce.boolean().default(true)),
  REQUIRE_LISTING_APPROVAL: emptyToUndefined(z.coerce.boolean().default(true)),

  CLOUDINARY_CLOUD_NAME: emptyToUndefined(z.string().optional()),
  CLOUDINARY_API_KEY: emptyToUndefined(z.string().optional()),
  CLOUDINARY_API_SECRET: emptyToUndefined(z.string().optional()),

  SMTP_HOST: emptyToUndefined(z.string().optional()),
  SMTP_PORT: emptyToUndefined(z.coerce.number().int().positive().optional()),
  SMTP_USER: emptyToUndefined(z.string().optional()),
  SMTP_PASS: emptyToUndefined(z.string().optional()),
  SMTP_FROM: emptyToUndefined(z.string().optional()),

  GOOGLE_MAPS_SERVER_KEY: emptyToUndefined(z.string().optional()),

  ADMIN_SEED_EMAIL: emptyToUndefined(z.string().email().optional()),
  ADMIN_SEED_PASSWORD: emptyToUndefined(z.string().min(8).optional()),
});

export type Env = z.infer<typeof envSchema>;

export class EnvValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvValidationError';
  }
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `- ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new EnvValidationError(`Invalid environment configuration:\n${issues}`);
  }

  const env = parsed.data;
  if (env.NODE_ENV === 'production' && !env.CLIENT_URL) {
    throw new EnvValidationError(
      'Invalid environment configuration:\n- CLIENT_URL: CLIENT_URL is required in production',
    );
  }
  return env;
}

export function loadDotEnvFile(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

let cachedEnv: Env | null = null;

export function getEnv(): Env {
  if (!cachedEnv) cachedEnv = loadEnv();
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}

export const env: Env = new Proxy({} as Env, {
  get(_target, prop) {
    return Reflect.get(getEnv() as object, prop);
  },
}) as Env;
