import type { FastifyPluginAsync } from "fastify";

const adminRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get(
    "/admin/ops/overview",
    {
      preHandler: [fastify.requireAuth, fastify.requireRole(["admin"])],
    },
    async () => {
      return {
        logs: {
          provider: "cloudwatch",
          status: "connected",
        },
        errors: {
          provider: "sentry",
          status: "connected",
        },
        jobs: {
          provider: "bullmq",
          status: "pending_worker_integration",
        },
      };
    },
  );
};

export default adminRoutes;
