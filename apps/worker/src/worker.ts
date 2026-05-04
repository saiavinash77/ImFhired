import { Worker } from "bullmq";
import { Pool } from "pg";
import { GoogleGenAI } from "@google/genai";
import { config } from "./config.js";

type AITaskName = "work-story-enrichment" | "assessment-started";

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

const pool = new Pool({
  connectionString: config.DATABASE_URL,
  max: 10,
});

const genAI = config.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: config.GEMINI_API_KEY }) : null;

function getRedisConnectionOptions(redisUrl: string) {
  const parsed = new URL(redisUrl);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    username: parsed.username || undefined,
    password: parsed.password || undefined,
  };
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
  let extractedSkills = ["communication"];
  let impactScore = 50;

  if (genAI) {
    const prompt = `Summarize and extract top skills from this work story in max 60 words: ${storyText}`;
    const response = await genAI.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
    });
    const text = response.text?.trim();
    if (text) {
      aiSummary = text.slice(0, 500);
      extractedSkills = ["problem-solving", "ownership"];
      impactScore = 72;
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
      "Tell me about one project where you improved a measurable business metric and explain your direct contribution.",
    ],
  );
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
