import type { FastifyPluginAsync } from "fastify";

const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/health", async () => {
    await fastify.db.query("SELECT 1");
    await fastify.redis.ping();

    return {
      status: "ok",
      service: "imfired-api",
      timestamp: new Date().toISOString(),
    };
  });
};

export default healthRoutes;
