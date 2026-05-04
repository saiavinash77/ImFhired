import fp from "fastify-plugin";
import { Queue } from "bullmq";
import { config } from "../config.js";

function getRedisConnectionOptions(redisUrl: string) {
  const parsed = new URL(redisUrl);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    username: parsed.username || undefined,
    password: parsed.password || undefined,
  };
}

declare module "fastify" {
  interface FastifyInstance {
    aiJobsQueue: Queue;
  }
}

export default fp(async (fastify) => {
  const aiJobsQueue = new Queue(config.AI_JOBS_QUEUE_NAME, {
    prefix: config.QUEUE_PREFIX,
    connection: getRedisConnectionOptions(config.REDIS_URL),
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
      removeOnComplete: 500,
      removeOnFail: 1000,
    },
  });

  fastify.decorate("aiJobsQueue", aiJobsQueue);

  fastify.addHook("onClose", async () => {
    await aiJobsQueue.close();
  });
});
