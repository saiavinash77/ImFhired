import "dotenv/config";
import { Worker } from "bullmq";
import { Pool } from "pg";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { config } from "./config.js";
import { PROMPTS } from "./prompts.js";

type AITaskName = "work-story-enrichment" | "assessment-started" | "assessment-score-turn";

type WorkStoryJobPayload = {
  workStoryId: string;
  talentCognitoId: string;
};

type AssessmentStartedPayload = {
  sessionId: string;
  talentCognitoId: string;
  provider: "gemini";
  modelName: string;
};

type AssessmentScoreTurnPayload = {
  sessionId: string;
  turnIndex: number;
  talentCognitoId: string;
  provider: "gemini";
  modelName: string;
};

const pool = new Pool({
  connectionString: config.DATABASE_URL,
  max: 10,
});

const genAI = config.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: config.GEMINI_API_KEY }) : null;

const workStoryExtractSchema = z.object({
  summary: z.string().min(1).max(1000),
  skills: z.array(z.string().min(1).max(64)).max(50),
  impact_score: z.number().int().min(0).max(100),
  signals: z.object({
    ownership: z.enum(["low", "medium", "high"]),
    credibility: z.enum(["low", "medium", "high"]),
    teamwork: z.enum(["low", "medium", "high"]),
  }),
});

const assessmentScoreSchema = z.object({
  turn_score: z.number().int().min(0).max(100),
  skill_tags: z.array(z.string().min(1).max(64)).max(20),
  feedback_summary: z.string().min(1).max(1000),
  next_question: z.string().max(600),
});

function getRedisConnectionOptions(redisUrl: string) {
  const parsed = new URL(redisUrl);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    username: parsed.username || undefined,
    password: parsed.password || undefined,
  };
}

function extractJsonObject(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    return null;
  }
  const candidate = text.slice(start, end + 1);
  try {
    return JSON.parse(candidate) as unknown;
  } catch {
    return null;
  }
}

async function processWorkStory(payload: WorkStoryJobPayload) {
  const { rows } = await pool.query(
    `
    SELECT id, story_text
    FROM work_stories
    WHERE id = $1
    LIMIT 1
    `,
    [payload.workStoryId],
  );

  if (rows.length === 0) {
    return;
  }

  const storyText = rows[0].story_text as string;
  let aiSummary = "AI enrichment pending";
  let extractedSkills: string[] = [];
  let impactScore = 0;

  if (genAI) {
    const prompt = `${PROMPTS.workStoryExtraction}

Work story:
${storyText}`;
    const response = await genAI.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
    });
    const text = response.text?.trim();
    if (text) {
      const parsed = workStoryExtractSchema.safeParse(extractJsonObject(text));
      if (parsed.success) {
        aiSummary = parsed.data.summary.slice(0, 500);
        extractedSkills = parsed.data.skills.slice(0, 20);
        impactScore = parsed.data.impact_score;
      } else {
        aiSummary = text.slice(0, 500);
        extractedSkills = [];
        impactScore = 0;
      }
    }
  }

  await pool.query(
    `
    UPDATE work_stories
    SET
      ai_summary = $2,
      extracted_skills = $3::text[],
      impact_score = $4,
      embedding_status = 'ready',
      updated_at = now()
    WHERE id = $1
    `,
    [payload.workStoryId, aiSummary, extractedSkills, impactScore],
  );
}

async function processAssessmentStarted(payload: AssessmentStartedPayload) {
  // Insert the first question. Later turns are generated once we have answers.
  await pool.query(
    `
    INSERT INTO assessment_turns (
      session_id,
      turn_index,
      ai_question_text
    )
    VALUES (
      $1,
      1,
      $2
    )
    `,
    [
      payload.sessionId,
      "Tell me about one project where you improved a measurable business metric. What was the baseline, what did you change, and what was the outcome?",
    ],
  );
}

async function processAssessmentScoreTurn(payload: AssessmentScoreTurnPayload) {
  const { rows } = await pool.query(
    `
    SELECT
      at.id,
      at.ai_question_text,
      at.candidate_answer_text,
      s.status
    FROM assessment_turns at
    JOIN assessment_sessions s ON s.id = at.session_id
    WHERE at.session_id = $1
      AND at.turn_index = $2
    LIMIT 1
    `,
    [payload.sessionId, payload.turnIndex],
  );

  if (rows.length === 0) {
    return;
  }
  if ((rows[0].status as string) !== "started") {
    return;
  }

  const question = (rows[0].ai_question_text as string) || "";
  const answer = (rows[0].candidate_answer_text as string) || "";
  if (!answer.trim()) {
    return;
  }

  let turnScore = 0;
  let skillTags: string[] = [];
  let feedbackSummary = "Scoring pending";
  let nextQuestion = "";

  if (genAI) {
    const prompt = `${PROMPTS.assessmentTurnScoring}

Question:
${question}

Answer:
${answer}`;
    const response = await genAI.models.generateContent({
      model: payload.modelName || "gemini-2.0-flash",
      contents: prompt,
    });
    const text = response.text?.trim() ?? "";
    const parsed = assessmentScoreSchema.safeParse(extractJsonObject(text));
    if (parsed.success) {
      turnScore = parsed.data.turn_score;
      skillTags = parsed.data.skill_tags.slice(0, 20);
      feedbackSummary = parsed.data.feedback_summary.slice(0, 500);
      nextQuestion = parsed.data.next_question.trim().slice(0, 500);
    } else if (text) {
      feedbackSummary = text.slice(0, 500);
    }
  }

  await pool.query(
    `
    UPDATE assessment_turns
    SET
      turn_score = $3,
      scored_skill_tags = $4::text[]
    WHERE session_id = $1 AND turn_index = $2
    `,
    [payload.sessionId, payload.turnIndex, turnScore, skillTags],
  );

  // Create next turn up to 6 turns (v1 guardrail).
  const nextTurnIndex = payload.turnIndex + 1;
  const shouldContinue = nextTurnIndex <= 6 && nextQuestion.length > 0;

  if (shouldContinue) {
    await pool.query(
      `
      INSERT INTO assessment_turns (session_id, turn_index, ai_question_text)
      VALUES ($1, $2, $3)
      ON CONFLICT DO NOTHING
      `,
      [payload.sessionId, nextTurnIndex, nextQuestion],
    );
  } else {
    await pool.query(
      `
      UPDATE assessment_sessions
      SET status = 'completed', completed_at = now()
      WHERE id = $1
      `,
      [payload.sessionId],
    );
  }

  // Optional: save feedback somewhere later (we don't have a DB column for it yet).
  void feedbackSummary;
}

async function startWorker() {
  const worker = new Worker(
    config.AI_JOBS_QUEUE_NAME,
    async (job) => {
      const taskName = job.name as AITaskName;
      if (taskName === "work-story-enrichment") {
        await processWorkStory(job.data as WorkStoryJobPayload);
        return;
      }
      if (taskName === "assessment-started") {
        await processAssessmentStarted(job.data as AssessmentStartedPayload);
        return;
      }
      if (taskName === "assessment-score-turn") {
        await processAssessmentScoreTurn(job.data as AssessmentScoreTurnPayload);
      }
    },
    {
      prefix: config.QUEUE_PREFIX,
      connection: getRedisConnectionOptions(config.REDIS_URL),
      concurrency: config.WORKER_CONCURRENCY,
    },
  );

  worker.on("completed", (job) => {
    // eslint-disable-next-line no-console
    console.log(`[worker] completed job ${job.id} (${job.name})`);
  });

  worker.on("failed", (job, error) => {
    // eslint-disable-next-line no-console
    console.error(`[worker] failed job ${job?.id} (${job?.name})`, error);
  });

  process.on("SIGINT", async () => {
    await worker.close();
    await pool.end();
    process.exit(0);
  });
}

startWorker().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error("Failed to start worker", error);
  await pool.end();
  process.exit(1);
});
