import fs from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config();

async function run() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const schemaPath = path.resolve(process.cwd(), "infrastructure", "db", "schema.sql");
  const schemaSql = await fs.readFile(schemaPath, "utf8");

  const pool = new Pool({
    connectionString: databaseUrl,
  });

  try {
    await pool.query(schemaSql);
    // eslint-disable-next-line no-console
    console.log("Schema applied successfully.");
  } finally {
    await pool.end();
  }
}

run().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Failed to apply schema:", error);
  process.exit(1);
});
