import Fastify from "fastify";
import type { FastifyError } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import sensible from "@fastify/sensible";
import * as Sentry from "@sentry/node";
import dotenv from "dotenv";
import { config } from "./config.js";
import dbPlugin from "./plugins/db.js";
import redisPlugin from "./plugins/redis.js";
import authPlugin from "./plugins/auth.js";
import queuePlugin from "./plugins/queue.js";
import healthRoutes from "./routes/health.js";
import talentRoutes from "./routes/talent.js";
import recruiterRoutes from "./routes/recruiter.js";
import adminRoutes from "./routes/admin.js";

dotenv.config();

if (config.SENTRY_DSN) {
  Sentry.init({
    dsn: config.SENTRY_DSN,
    environment: config.NODE_ENV,
    tracesSampleRate: config.NODE_ENV === "production" ? 0.1 : 1.0,
  });
}

export function buildApp() {
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL,
    },
  });

  app.register(sensible);
  app.register(helmet);
  app.register(cors, {
    origin: [config.FRONTEND_ORIGIN],
    credentials: true,
  });
  app.register(rateLimit, {
    max: 120,
    timeWindow: "1 minute",
  });

  app.register(dbPlugin);
  app.register(redisPlugin);
  app.register(queuePlugin);
  app.register(authPlugin);

  app.setErrorHandler((error: FastifyError, request, reply) => {
    request.log.error({ err: error }, "Unhandled API error");
    Sentry.captureException(error);

    if (reply.sent) {
      return;
    }
    return reply.code(error.statusCode ?? 500).send({
      message: error.statusCode && error.statusCode < 500 ? error.message : "Something went wrong",
    });
  });

  app.register(healthRoutes, { prefix: "/api" });
  app.register(talentRoutes, { prefix: "/api" });
  app.register(recruiterRoutes, { prefix: "/api" });
  app.register(adminRoutes, { prefix: "/api" });

  return app;
}
