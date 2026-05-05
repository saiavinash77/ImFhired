import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

const updateTalentProfileSchema = z.object({
  fullName: z.string().min(1).max(120),
  headline: z.string().max(160).optional(),
  bio: z.string().max(500).optional(),
  currentLocation: z.string().max(120).optional(),
  openToRemote: z.boolean().optional(),
  openToRelocation: z.boolean().optional(),
  yearsExperience: z.number().int().min(0).max(60).optional(),
});

const workStorySchema = z.object({
  title: z.string().min(5).max(120),
  storyText: z.string().min(20).max(200),
});

const recruiterBlockSchema = z.object({
  recruiterId: z.string().uuid(),
  isHidden: z.boolean(),
  reason: z.string().max(240).optional(),
});

const assessmentSessionSchema = z.object({
  modelName: z.string().min(2).max(128).default("gemini-2.0-flash"),
});

const assessmentAnswerSchema = z.object({
  answerText: z.string().min(1).max(4000),
});

const talentRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get(
    "/talent/profile/me",
    {
      preHandler: [fastify.requireAuth, fastify.requireRole(["talent"])],
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { rows } = await fastify.db.query(
        `
        SELECT tp.*, u.email, u.role
        FROM talent_profiles tp
        JOIN users u ON u.id = tp.user_id
        WHERE u.cognito_id = $1
        LIMIT 1
        `,
        [user.sub],
      );

      if (rows.length === 0) {
        return reply.code(404).send({ message: "Talent profile not found" });
      }

      return { data: rows[0] };
    },
  );

  fastify.put(
    "/talent/profile",
    {
      preHandler: [fastify.requireAuth, fastify.requireRole(["talent"])],
    },
    async (request, reply) => {
      const user = request.authUser!;
      const parsed = updateTalentProfileSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          message: "Invalid input",
          errors: parsed.error.flatten(),
        });
      }

      const payload = parsed.data;
      const { rowCount } = await fastify.db.query(
        `
        UPDATE talent_profiles tp
        SET
          full_name = $1,
          headline = $2,
          bio = $3,
          current_location = $4,
          open_to_remote = COALESCE($5, tp.open_to_remote),
          open_to_relocation = COALESCE($6, tp.open_to_relocation),
          years_experience = COALESCE($7, tp.years_experience),
          updated_at = now()
        FROM users u
        WHERE tp.user_id = u.id
          AND u.cognito_id = $8
        `,
        [
          payload.fullName,
          payload.headline ?? null,
          payload.bio ?? null,
          payload.currentLocation ?? null,
          payload.openToRemote ?? null,
          payload.openToRelocation ?? null,
          payload.yearsExperience ?? null,
          user.sub,
        ],
      );

      if (!rowCount) {
        return reply.code(404).send({ message: "Talent profile not found" });
      }

      await fastify.redis.del(`talent_profile:${user.sub}`);
      return { message: "Profile updated" };
    },
  );

  fastify.get(
    "/talent/verification/me",
    {
      preHandler: [fastify.requireAuth, fastify.requireRole(["talent"])],
    },
    async (request, reply) => {
      const user = request.authUser!;
      const { rows } = await fastify.db.query(
        `
        SELECT
          tp.verification_stars,
          v.status,
          v.score,
          v.updated_at
        FROM talent_profiles tp
        JOIN users u ON u.id = tp.user_id
        LEFT JOIN LATERAL (
          SELECT status, score, updated_at
          FROM verifications
          WHERE talent_id = tp.id
          ORDER BY updated_at DESC
          LIMIT 1
        ) v ON TRUE
        WHERE u.cognito_id = $1
        LIMIT 1
        `,
        [user.sub],
      );

      if (rows.length === 0) {
        return reply.code(404).send({ message: "Talent profile not found" });
      }

      return { data: rows[0] };
    },
  );

  fastify.post(
    "/talent/work-stories",
    {
      preHandler: [fastify.requireAuth, fastify.requireRole(["talent"])],
    },
    async (request, reply) => {
      const user = request.authUser!;
      const parsed = workStorySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ message: "Invalid input", errors: parsed.error.flatten() });
      }

      const { rows } = await fastify.db.query(
        `
        WITH talent AS (
          SELECT tp.id
          FROM talent_profiles tp
          JOIN users u ON u.id = tp.user_id
          WHERE u.cognito_id = $1
          LIMIT 1
        )
        INSERT INTO work_stories (talent_id, title, story_text, status)
        SELECT talent.id, $2, $3, 'draft'
        FROM talent
        RETURNING id, title, story_text, status, created_at
        `,
        [user.sub, parsed.data.title, parsed.data.storyText],
      );

      if (rows.length === 0) {
        return reply.code(404).send({ message: "Talent profile not found" });
      }

      // BullMQ worker will pick this up in next phase.
      await fastify.aiJobsQueue.add("work-story-enrichment", {
        workStoryId: rows[0].id,
        talentCognitoId: user.sub,
      });

      return reply.code(201).send({
        message: "Work story saved and queued for AI enrichment",
        data: rows[0],
      });
    },
  );

  fastify.put(
    "/talent/privacy/recruiter-visibility",
    {
      preHandler: [fastify.requireAuth, fastify.requireRole(["talent"])],
    },
    async (request, reply) => {
      const user = request.authUser!;
      const parsed = recruiterBlockSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ message: "Invalid input", errors: parsed.error.flatten() });
      }

      if (parsed.data.isHidden) {
        await fastify.db.query(
          `
          WITH ids AS (
            SELECT tp.id AS talent_id, rp.id AS recruiter_id
            FROM talent_profiles tp
            JOIN users tu ON tu.id = tp.user_id
            JOIN recruiter_profiles rp ON rp.id = $2
            WHERE tu.cognito_id = $1
          )
          INSERT INTO recruiter_visibility_blocks (talent_id, recruiter_id, reason)
          SELECT talent_id, recruiter_id, $3
          FROM ids
          ON CONFLICT (talent_id, recruiter_id)
          DO UPDATE SET reason = EXCLUDED.reason
          `,
          [user.sub, parsed.data.recruiterId, parsed.data.reason ?? null],
        );
      } else {
        await fastify.db.query(
          `
          DELETE FROM recruiter_visibility_blocks rvb
          USING talent_profiles tp, users u
          WHERE rvb.talent_id = tp.id
            AND tp.user_id = u.id
            AND u.cognito_id = $1
            AND rvb.recruiter_id = $2
          `,
          [user.sub, parsed.data.recruiterId],
        );
      }

      return { message: parsed.data.isHidden ? "Recruiter hidden successfully" : "Recruiter visibility restored" };
    },
  );

  fastify.post(
    "/talent/assessments/session",
    {
      preHandler: [fastify.requireAuth, fastify.requireRole(["talent"])],
    },
    async (request, reply) => {
      const user = request.authUser!;
      const parsed = assessmentSessionSchema.safeParse(request.body ?? {});
      if (!parsed.success) {
        return reply.code(400).send({ message: "Invalid input", errors: parsed.error.flatten() });
      }

      const { rows } = await fastify.db.query(
        `
        WITH talent AS (
          SELECT tp.id
          FROM talent_profiles tp
          JOIN users u ON u.id = tp.user_id
          WHERE u.cognito_id = $1
          LIMIT 1
        )
        INSERT INTO assessment_sessions (talent_id, provider, model_name, status)
        SELECT talent.id, 'gemini', $2, 'started'
        FROM talent
        RETURNING id, provider, model_name, status, started_at
        `,
        [user.sub, parsed.data.modelName],
      );

      if (rows.length === 0) {
        return reply.code(404).send({ message: "Talent profile not found" });
      }

      await fastify.aiJobsQueue.add("assessment-started", {
        sessionId: rows[0].id,
        talentCognitoId: user.sub,
        provider: "gemini",
        modelName: parsed.data.modelName,
      });

      return reply.code(201).send({ data: rows[0] });
    },
  );

  fastify.get(
    "/talent/assessments/:sessionId/turns",
    {
      preHandler: [fastify.requireAuth, fastify.requireRole(["talent"])],
    },
    async (request, reply) => {
      const user = request.authUser!;
      const params = z.object({ sessionId: z.string().uuid() }).safeParse(request.params);
      if (!params.success) {
        return reply.code(400).send({ message: "Invalid session id" });
      }

      const { rows } = await fastify.db.query(
        `
        SELECT
          at.turn_index,
          at.ai_question_text,
          at.candidate_answer_text,
          at.scored_skill_tags,
          at.turn_score,
          at.created_at
        FROM assessment_turns at
        JOIN assessment_sessions s ON s.id = at.session_id
        JOIN talent_profiles tp ON tp.id = s.talent_id
        JOIN users u ON u.id = tp.user_id
        WHERE u.cognito_id = $1
          AND s.id = $2
        ORDER BY at.turn_index ASC
        `,
        [user.sub, params.data.sessionId],
      );

      return { data: rows };
    },
  );

  fastify.post(
    "/talent/assessments/:sessionId/turns/:turnIndex/answer",
    {
      preHandler: [fastify.requireAuth, fastify.requireRole(["talent"])],
    },
    async (request, reply) => {
      const user = request.authUser!;
      const params = z
        .object({
          sessionId: z.string().uuid(),
          turnIndex: z.coerce.number().int().min(1).max(20),
        })
        .safeParse(request.params);
      const body = assessmentAnswerSchema.safeParse(request.body);
      if (!params.success || !body.success) {
        return reply.code(400).send({ message: "Invalid request payload" });
      }

      const { rowCount } = await fastify.db.query(
        `
        UPDATE assessment_turns at
        SET candidate_answer_text = $4
        FROM assessment_sessions s
        JOIN talent_profiles tp ON tp.id = s.talent_id
        JOIN users u ON u.id = tp.user_id
        WHERE at.session_id = s.id
          AND at.session_id = $1
          AND at.turn_index = $2
          AND u.cognito_id = $3
        `,
        [params.data.sessionId, params.data.turnIndex, user.sub, body.data.answerText],
      );

      if (!rowCount) {
        return reply.code(404).send({ message: "Assessment turn not found" });
      }

      await fastify.aiJobsQueue.add("assessment-score-turn", {
        sessionId: params.data.sessionId,
        turnIndex: params.data.turnIndex,
        talentCognitoId: user.sub,
        provider: "gemini",
        modelName: "gemini-2.0-flash",
      });

      return reply.code(202).send({ message: "Answer received and queued for scoring" });
    },
  );
};

export default talentRoutes;
