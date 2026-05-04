import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  REDIS_URL: z.string().min(1, "REDIS_URL is required"),
  QUEUE_PREFIX: z.string().min(1).default("imfired"),
  AI_JOBS_QUEUE_NAME: z.string().min(1).default("ai-jobs"),
  AWS_REGION: z.string().min(1, "AWS_REGION is required"),
  COGNITO_USER_POOL_ID: z.string().min(1, "COGNITO_USER_POOL_ID is required"),
  COGNITO_CLIENT_ID: z.string().min(1, "COGNITO_CLIENT_ID is required"),
  COGNITO_JWT_ISSUER: z.string().url("COGNITO_JWT_ISSUER must be a valid URL"),
  COGNITO_JWKS_URI: z.string().url("COGNITO_JWKS_URI must be a valid URL"),
  FRONTEND_ORIGIN: z.string().url("FRONTEND_ORIGIN must be a valid URL"),
  JWT_INTERNAL_SECRET: z.string().min(32, "JWT_INTERNAL_SECRET must be at least 32 chars"),
  SENTRY_DSN: z.string().optional(),
  LOCAL_AUTH_BYPASS: z.coerce.boolean().default(false),
  GEMINI_API_KEY: z.string().optional(),
  WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(50).default(5),
  SEARCH_SYNC_ENABLED: z.coerce.boolean().default(false),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
  throw new Error(`Invalid environment configuration: ${issues}`);
}

export const config = parsed.data;
