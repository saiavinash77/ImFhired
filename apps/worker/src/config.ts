import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  REDIS_URL: z.string().min(1, "REDIS_URL is required"),
  QUEUE_PREFIX: z.string().min(1).default("imfired"),
  AI_JOBS_QUEUE_NAME: z.string().min(1).default("ai-jobs"),
  WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(50).default(5),
  GEMINI_API_KEY: z.string().optional(),
  SEARCH_SYNC_ENABLED: z.coerce.boolean().default(false),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
  throw new Error(`Invalid worker environment configuration: ${issues}`);
}

export const config = parsed.data;
