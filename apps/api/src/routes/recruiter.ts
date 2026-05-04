import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

const contactSchema = z.object({
  message: z.string().min(1).max(500),
});

const recruiterRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post(
    "/recruiter/contacts/:talentId",
    {
      preHandler: [fastify.requireAuth, fastify.requireRole(["recruiter"])],
    },
    async (request, reply) => {
      const user = request.authUser!;
      const params = z.object({ talentId: z.string().uuid() }).safeParse(request.params);
      const body = contactSchema.safeParse(request.body);

      if (!params.success || !body.success) {
        return reply.code(400).send({ message: "Invalid request payload" });
      }

      const { rows: recruiterRows } = await fastify.db.query(
        `
        SELECT rp.id AS recruiter_id
        FROM recruiter_profiles rp
        JOIN users u ON u.id = rp.user_id
        WHERE u.cognito_id = $1
        LIMIT 1
        `,
        [user.sub],
      );

      if (recruiterRows.length === 0) {
        return reply.code(404).send({ message: "Recruiter profile not found" });
      }

      const recruiterId = recruiterRows[0].recruiter_id as string;

      const { rows: blockedRows } = await fastify.db.query(
        `
        SELECT 1
        FROM recruiter_visibility_blocks
        WHERE talent_id = $1
          AND recruiter_id = $2
        LIMIT 1
        `,
        [params.data.talentId, recruiterId],
      );

      if (blockedRows.length > 0) {
        return reply.code(403).send({ message: "Candidate is not visible to your recruiter account" });
      }

      await fastify.db.query(
        `
        INSERT INTO recruiter_contacts (recruiter_id, talent_id, message)
        VALUES ($1, $2, $3)
        ON CONFLICT (recruiter_id, talent_id)
        DO UPDATE SET
          message = EXCLUDED.message,
          status = 'sent',
          contacted_at = now(),
          responded_at = NULL
        `,
        [recruiterId, params.data.talentId, body.data.message],
      );

      await fastify.redis.del(`recruiter_profile:${recruiterId}`);
      return reply.code(201).send({ message: "Contact request sent" });
    },
  );
};

export default recruiterRoutes;
